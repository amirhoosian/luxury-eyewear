import { NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/api/security";
import { getAccessToken } from "@/lib/directus/session";
import { DIRECTUS_URL } from "@/lib/directus/server";
import { isWooCommerce, wordpressInternalUrl } from "@/lib/woocommerce/env";
import { getSessionUser, readSessionToken } from "@/lib/woocommerce/session";
import {
  deleteWooCustomerAddress,
  getWooCustomerAddresses,
  resolveWooCustomerAddress,
  saveWooCustomerAddress,
  setDefaultWooCustomerAddress,
  toShippingAddress,
} from "@/lib/woocommerce/customer";
import {
  getWooCustomerOrder,
  getWooCustomerOrderRaw,
  listWooCustomerOrders,
  mapCustomerOrder,
} from "@/lib/woocommerce/customer-orders";
import { createWooOrder, findWooOrderByClientId, type WooOrderLineInput } from "@/lib/woocommerce/orders";
import { getWooPaymentInfo } from "@/lib/woocommerce/payment-info";
import { listShippingZones } from "@/lib/woocommerce/shipping";
import { calculateShippingCost, methodServesAddress } from "@/lib/shipping/settings";
import { validateShippingAddress } from "@/lib/shipping/validation";
import { wcRequest } from "@/lib/woocommerce/client";
import { errorResponse } from "@/lib/errors/response";

/**
 * Headless commerce bridge.
 *
 * - WooCommerce mode: the customer's address book lives in the WordPress
 *   customer meta (`onyx_addresses`, with a native shipping mirror); checkout
 *   resolves the address from that book (never from client-supplied fields) and
 *   creates a real WooCommerce order in `pending` status with the manual
 *   bank-transfer gateway. Payment is never marked paid here.
 * - Directus mode: the legacy authenticated proxy is preserved unchanged.
 */

type RouteContext = { params: Promise<{ path?: string[] }> };

const FORWARDED_METHODS = ["GET", "POST", "PATCH", "DELETE"] as const;
const RECEIPT_MAX_BYTES = 5 * 1024 * 1024;
const RECEIPT_EXTENSIONS = new Set(["pdf", "jpg", "jpeg", "png", "webp"]);
const RECEIPT_MIME_TYPES = new Set(["application/pdf", "image/jpeg", "image/png", "image/webp"]);

function jsonError(status: number, message: string, fields?: Record<string, string>) {
  return NextResponse.json({ message, code: "validation", ...(fields ? { fields } : {}) }, { status });
}

function parseItems(input: unknown): { items: WooOrderLineInput[] } | { error: string } {
  const rows = Array.isArray(input) ? input : [];
  if (rows.length === 0) return { error: "سبد خرید شما خالی است." };
  const items: WooOrderLineInput[] = [];
  for (const row of rows) {
    const record = row && typeof row === "object" ? (row as Record<string, unknown>) : {};
    const productId = Number(record.product_id);
    const quantity = Number(record.quantity);
    const variation = record.variation_id === null || record.variation_id === undefined ? null : Number(record.variation_id);
    if (
      !Number.isSafeInteger(productId) ||
      productId <= 0 ||
      !Number.isSafeInteger(quantity) ||
      quantity <= 0 ||
      quantity > 99 ||
      (variation !== null && (!Number.isSafeInteger(variation) || variation <= 0))
    ) {
      return { error: "یکی از اقلام سبد معتبر نیست؛ لطفاً سبد خرید را بررسی کنید." };
    }
    items.push({ product_id: productId, variation_id: variation, quantity });
  }
  return { items };
}

async function streamWordPressFile(path: string, token: string): Promise<NextResponse> {
  const upstream = await fetch(`${wordpressInternalUrl()}/wp-json/onyx/v1${path}`, {
    headers: { Authorization: `Bearer ${token}`, Accept: "*/*" },
    cache: "no-store",
    signal: AbortSignal.timeout(20000),
  }).catch(() => null);

  if (!upstream) {
    return NextResponse.json({ message: "خواندن رسید پرداخت ممکن نشد." }, { status: 503 });
  }
  if (!upstream.ok) {
    const payload: unknown = await upstream.json().catch(() => null);
    return NextResponse.json(payload ?? { message: "خواندن رسید پرداخت ممکن نشد." }, { status: upstream.status });
  }

  const headers = new Headers();
  headers.set("Content-Type", upstream.headers.get("content-type") ?? "application/octet-stream");
  headers.set("Content-Disposition", upstream.headers.get("content-disposition") ?? "inline");
  headers.set("Cache-Control", "private, no-store");
  headers.set("X-Content-Type-Options", "nosniff");
  return new NextResponse(upstream.body, { status: 200, headers });
}

async function uploadReceipt(request: Request, orderId: string, token: string): Promise<NextResponse> {
  const form = await request.formData().catch(() => null);
  const file = form?.get("receipt");
  if (!form || !file || typeof file === "string") {
    return jsonError(400, "فایل رسید پرداخت را انتخاب کنید.");
  }
  const upload = file as File;
  if (upload.size === 0) return jsonError(400, "فایل رسید خالی است.");
  if (upload.size > RECEIPT_MAX_BYTES) {
    return jsonError(413, "حجم فایل رسید نباید بیشتر از ۵ مگابایت باشد.");
  }
  const extension = (upload.name.split(".").pop() ?? "").toLowerCase();
  if (!RECEIPT_EXTENSIONS.has(extension) || (upload.type && !RECEIPT_MIME_TYPES.has(upload.type))) {
    return jsonError(400, "فرمت فایل رسید باید PDF، JPG، PNG یا WEBP باشد.");
  }

  const upstreamForm = new FormData();
  upstreamForm.append("receipt", upload, upload.name);
  const reference = form.get("reference_number");
  if (typeof reference === "string" && reference.trim()) {
    upstreamForm.append("reference_number", reference.trim());
  }

  const upstream = await fetch(`${wordpressInternalUrl()}/wp-json/onyx/v1/orders/${orderId}/receipt`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
    body: upstreamForm,
    cache: "no-store",
    signal: AbortSignal.timeout(30000),
  }).catch(() => null);

  if (!upstream) {
    return NextResponse.json({ message: "ارسال رسید ممکن نشد؛ اتصال را بررسی کنید." }, { status: 503 });
  }
  const payload: unknown = await upstream.json().catch(() => null);
  if (!upstream.ok) {
    return NextResponse.json(payload ?? { message: "ثبت رسید پرداخت ممکن نشد." }, { status: upstream.status });
  }
  return NextResponse.json(payload, { status: 201 });
}

async function handleWoo(request: Request, suffix: string, method: string): Promise<NextResponse> {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ message: "برای این عملیات باید وارد حساب شوید." }, { status: 401 });
  }

  const segments = suffix.split("/").filter(Boolean);

  /* ------------------------------- addresses ------------------------------ */
  if (segments[0] === "addresses") {
    const addressId = segments[1] ? Number(segments[1]) : null;
    if (addressId !== null && (!Number.isSafeInteger(addressId) || addressId <= 0)) {
      return jsonError(400, "شناسهٔ آدرس نامعتبر است.");
    }

    try {
      if (segments.length === 1 && method === "GET") {
        return NextResponse.json({ data: await getWooCustomerAddresses(user.id) });
      }

      if (segments.length === 1 && method === "POST") {
        const body = await request.json().catch(() => null);
        if (!body) return jsonError(400, "دادهٔ نامعتبر است.");
        const result = await saveWooCustomerAddress(user.id, body);
        return NextResponse.json({ data: result.address, addresses: result.addresses }, { status: 201 });
      }

      if (segments.length === 2 && method === "PATCH") {
        const body = await request.json().catch(() => null);
        if (!body) return jsonError(400, "دادهٔ نامعتبر است.");
        const result = await saveWooCustomerAddress(user.id, body, addressId);
        return NextResponse.json({ data: result.address, addresses: result.addresses });
      }

      if (segments.length === 3 && segments[2] === "default" && method === "POST") {
        const addresses = await setDefaultWooCustomerAddress(user.id, addressId as number);
        return NextResponse.json({ data: addresses });
      }

      if (segments.length === 2 && method === "DELETE") {
        const addresses = await deleteWooCustomerAddress(user.id, addressId as number);
        return NextResponse.json({ data: addresses });
      }
    } catch (error) {
      return errorResponse(error, "ذخیرهٔ آدرس ممکن نشد.");
    }

    return NextResponse.json({ message: "این عملیات برای آدرس پشتیبانی نمی‌شود." }, { status: 405 });
  }

  /* -------------------------------- checkout ------------------------------ */
  if (suffix === "checkout" && method === "POST") {
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body) return jsonError(400, "دادهٔ نامعتبر است.");

    const addressId = Number(body.address_id);
    if (!Number.isSafeInteger(addressId) || addressId <= 0) {
      return jsonError(400, "لطفاً آدرس تحویل سفارش را انتخاب کنید.");
    }

    try {
      // Ownership is enforced here: the client can only check out with an
      // address that belongs to its own address book.
      const saved = await resolveWooCustomerAddress(user.id, addressId);
      if (!saved) {
        return jsonError(400, "آدرس انتخاب‌شده معتبر نیست یا به این حساب تعلق ندارد.");
      }
      const addressResult = validateShippingAddress(toShippingAddress(saved));
      if (!addressResult.ok) {
        const message = Object.values(addressResult.errors).find(Boolean) ?? "اطلاعات آدرس معتبر نیست.";
        return jsonError(400, message, addressResult.errors);
      }

      const parsedItems = parseItems(body.items);
      if ("error" in parsedItems) return jsonError(400, parsedItems.error);
      const items = parsedItems.items;

      const methodId = Number((body.shipping_quote as { method_id?: unknown } | undefined)?.method_id ?? body.shipping_method_id);
      if (!Number.isFinite(methodId) || methodId <= 0) {
        return jsonError(400, "روش ارسال را انتخاب کنید.");
      }

      const clientOrderId = request.headers.get("idempotency-key")?.trim() || null;
      if (clientOrderId) {
        const existing = await findWooOrderByClientId(user.id, clientOrderId);
        if (existing) {
          return NextResponse.json({
            data: {
              order_id: existing.id,
              order_number: existing.number,
              total: existing.total,
              status: existing.status,
              idempotent: true,
            },
          });
        }
      }

      // Server-side subtotal for free-shipping thresholds and order validation.
      const ids = [...new Set(items.map((item) => String(item.product_id)))];
      const products = await wcRequest<{ id: number; price: string }[]>("/products", {
        query: { include: ids.join(","), per_page: 100, status: "publish" },
      });
      const priceMap = new Map(products.map((product) => [String(product.id), Number(product.price)]));
      const subtotal = items.reduce(
        (total, item) => total + (priceMap.get(String(item.product_id)) ?? 0) * item.quantity,
        0,
      );

      const zones = await listShippingZones();
      const shippingMethod = zones
        .flatMap((zone) => zone.methods)
        .find(
          (method) =>
            method.id === methodId && method.active && methodServesAddress(method, addressResult.value),
        );
      if (!shippingMethod) {
        return jsonError(400, "روش ارسال انتخاب‌شده معتبر نیست یا برای این آدرس فعال نیست.");
      }

      const cost = calculateShippingCost(shippingMethod, subtotal);
      const shipping = {
        method_id: shippingMethod.method_id,
        method_title: shippingMethod.name_fa,
        total: cost.requires_confirmation ? "0" : String(cost.amount),
      };

      const order = await createWooOrder({
        customerId: user.id,
        email: user.email,
        address: addressResult.value,
        addressId,
        items,
        shipping,
        discountCode: typeof body.discount_code === "string" ? body.discount_code.trim() : null,
        customerNote: addressResult.value.instructions,
        clientOrderId,
        shippingRequiresConfirmation: cost.requires_confirmation,
        location: {
          latitude: addressResult.value.latitude ?? null,
          longitude: addressResult.value.longitude ?? null,
          source: addressResult.value.location_source ?? null,
        },
      });

      return NextResponse.json(
        {
          data: {
            order_id: order.id,
            order_number: order.number,
            total: order.total,
            status: order.status,
            payment_url: `/account/orders/${order.id}/pay`,
          },
        },
        { status: 201 },
      );
    } catch (error) {
      return errorResponse(error, "ثبت سفارش ممکن نشد؛ لطفاً دوباره تلاش کنید.");
    }
  }

  /* --------------------------------- orders ------------------------------- */
  if (segments[0] === "orders") {
    const orderId = segments[1];
    if (orderId !== undefined && (!/^\d+$/.test(orderId) || Number(orderId) <= 0)) {
      return jsonError(400, "شناسهٔ سفارش نامعتبر است.");
    }

    try {
      if (segments.length === 1 && method === "GET") {
        return NextResponse.json({ data: await listWooCustomerOrders(user.id) });
      }

      if (segments.length === 2 && method === "GET" && orderId) {
        return NextResponse.json({ data: await getWooCustomerOrder(user.id, orderId) });
      }

      if (segments.length === 3 && orderId && method === "GET") {
        const order = await getWooCustomerOrder(user.id, orderId);
        if (segments[2] === "payments") {
          return NextResponse.json({ data: order.payments });
        }
        if (segments[2] === "tracking") {
          return NextResponse.json({ data: order.shipments });
        }
        if (segments[2] === "receipt") {
          const token = await readSessionToken();
          if (!token) return jsonError(401, "برای این عملیات باید وارد حساب شوید.");
          const payment = new URL(request.url).searchParams.get("payment");
          const query = payment ? `?payment=${encodeURIComponent(payment)}` : "";
          return streamWordPressFile(`/orders/${order.id}/receipt${query}`, token);
        }
      }

      if (segments.length === 3 && orderId && segments[2] === "receipt" && method === "POST") {
        // Verify ownership before uploading, then let WordPress re-check it.
        const raw = await getWooCustomerOrderRaw(user.id, orderId);
        const mapped = mapCustomerOrder(raw);
        if (!mapped.can_submit_receipt) {
          return jsonError(409, "در وضعیت فعلی سفارش امکان ارسال رسید وجود ندارد.");
        }
        const token = await readSessionToken();
        if (!token) return jsonError(401, "برای این عملیات باید وارد حساب شوید.");
        return await uploadReceipt(request, String(raw.id), token);
      }
    } catch (error) {
      return errorResponse(error, "خواندن اطلاعات سفارش ممکن نشد.");
    }

    return NextResponse.json({ message: "این عملیات برای سفارش پشتیبانی نمی‌شود." }, { status: 405 });
  }

  /* ------------------------------ payment info ----------------------------- */
  if (segments[0] === "payment-info" && method === "GET") {
    const orderId = new URL(request.url).searchParams.get("order_id");
    if (!orderId || !/^\d+$/.test(orderId)) {
      return jsonError(400, "شناسهٔ سفارش نامعتبر است.");
    }
    try {
      // Payment instructions are only shown to the owner of the order.
      await getWooCustomerOrderRaw(user.id, orderId);
      return NextResponse.json({ data: await getWooPaymentInfo() });
    } catch (error) {
      return errorResponse(error, "خواندن اطلاعات پرداخت ممکن نشد.");
    }
  }

  return NextResponse.json(
    { message: "این عملیات در حالت فروشگاه ووکامرس پشتیبانی نمی‌شود." },
    { status: 501 },
  );
}

/** Directus legacy proxy. */
async function handleDirectus(request: Request, method: string, suffix: string): Promise<NextResponse> {
  const token = await getAccessToken();
  if (!token) return NextResponse.json({ message: "برای این عملیات باید وارد حساب شوید." }, { status: 401 });

  const incoming = new URL(request.url);
  const target = `${DIRECTUS_URL}/eyewear-commerce${suffix ? `/${suffix}` : ""}${incoming.search}`;

  const forward = async (accessToken: string) => {
    const headers: Record<string, string> = { Authorization: `Bearer ${accessToken}`, Accept: "application/json" };
    const bodyText = method === "GET" ? undefined : await request.text();
    if (bodyText !== undefined) headers["Content-Type"] = "application/json";
    const idempotencyKey = request.headers.get("idempotency-key");
    if (idempotencyKey) headers["Idempotency-Key"] = idempotencyKey;
    return fetch(target, {
      method,
      headers,
      body: bodyText,
      cache: "no-store",
      signal: AbortSignal.timeout(20000),
    });
  };

  let response = await forward(token);
  if (response.status === 401) {
    const refreshed = await getAccessToken();
    if (refreshed) response = await forward(refreshed);
  }

  const payload: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const message =
      payload && typeof payload === "object" && "errors" in payload
        ? (payload as { errors?: { message?: string }[] }).errors?.[0]?.message
        : undefined;
    return NextResponse.json({ message: message ?? "درخواست فروشگاه ناموفق بود." }, { status: response.status });
  }
  return NextResponse.json(payload);
}

async function handle(request: Request, context: RouteContext): Promise<NextResponse> {
  const method = request.method.toUpperCase();
  if (!FORWARDED_METHODS.includes(method as (typeof FORWARDED_METHODS)[number])) {
    return NextResponse.json({ message: "روش درخواست پشتیبانی نمی‌شود." }, { status: 405 });
  }
  if (method !== "GET" && !assertSameOrigin(request)) {
    return NextResponse.json({ message: "درخواست نامعتبر است." }, { status: 403 });
  }

  const { path } = await context.params;
  const suffix = (path ?? []).join("/");

  if (isWooCommerce()) {
    return handleWoo(request, suffix, method);
  }

  return handleDirectus(request, method, suffix);
}

export const GET = handle;
export const POST = handle;
export const PATCH = handle;
export const DELETE = handle;
