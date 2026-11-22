import { NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/api/security";
import { getAccessToken } from "@/lib/directus/session";
import { DIRECTUS_URL } from "@/lib/directus/server";
import { isWooCommerce } from "@/lib/woocommerce/env";
import { getSessionUser } from "@/lib/woocommerce/session";
import { getWooCustomer, mapCustomerAddress, saveWooCustomerAddress } from "@/lib/woocommerce/customer";
import { createWooOrder, type WooOrderLineInput } from "@/lib/woocommerce/orders";
import { listShippingZones } from "@/lib/woocommerce/shipping";
import { calculateShippingCost, methodServesAddress } from "@/lib/shipping/settings";
import { validateShippingAddress } from "@/lib/shipping/validation";
import { wcRequest } from "@/lib/woocommerce/client";
import { AppError } from "@/lib/errors/messages";
import { errorResponse } from "@/lib/errors/response";

/**
 * Headless commerce bridge.
 *
 * - WooCommerce mode: addresses are stored on the WordPress customer (shipping
 *   fields + a private `onyx_address` meta blob for coordinates/extended data);
 *   checkout creates a real WooCommerce order in `pending` status with the
 *   manual bank-transfer gateway. Payment is never marked paid here.
 * - Directus mode: the legacy authenticated proxy is preserved unchanged.
 */

type RouteContext = { params: Promise<{ path?: string[] }> };

const FORWARDED_METHODS = ["GET", "POST", "PATCH", "DELETE"] as const;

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

async function handleWoo(request: Request, suffix: string, method: string): Promise<NextResponse> {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ message: "برای این عملیات باید وارد حساب شوید." }, { status: 401 });
  }

  if (suffix === "addresses" && method === "GET") {
    try {
      const customer = await getWooCustomer(user.id);
      const address = customer ? mapCustomerAddress(customer) : null;
      return NextResponse.json({ data: address ? [address] : [] });
    } catch (error) {
      return errorResponse(error, "خواندن آدرس‌های کاربر ممکن نشد.");
    }
  }

  if (suffix === "addresses" && method === "POST") {
    const body = await request.json().catch(() => null);
    if (!body) return jsonError(400, "دادهٔ نامعتبر است.");
    try {
      const address = await saveWooCustomerAddress(user.id, body);
      return NextResponse.json({ data: address }, { status: 201 });
    } catch (error) {
      return errorResponse(error, "ذخیرهٔ آدرس ممکن نشد.");
    }
  }

  if (suffix === "checkout" && method === "POST") {
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body) return jsonError(400, "دادهٔ نامعتبر است.");

    const addressResult = validateShippingAddress(body.shipping_address);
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

    try {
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
        items,
        shipping,
        discountCode: typeof body.discount_code === "string" ? body.discount_code.trim() : null,
        customerNote: addressResult.value.instructions,
        clientOrderId: request.headers.get("idempotency-key"),
        shippingRequiresConfirmation: cost.requires_confirmation,
        location: {
          latitude: addressResult.value.latitude ?? null,
          longitude: addressResult.value.longitude ?? null,
          source: addressResult.value.location_source ?? null,
        },
      });

      return NextResponse.json(
        { data: { order_number: order.number, total: order.total, status: order.status } },
        { status: 201 },
      );
    } catch (error) {
      return errorResponse(error, "ثبت سفارش ممکن نشد؛ لطفاً دوباره تلاش کنید.");
    }
  }

  return NextResponse.json(
    { message: "این عملیات در حالت فروشگاه ووکامرس پشتیبانی نمی‌شود." },
    { status: 501 },
  );
}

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