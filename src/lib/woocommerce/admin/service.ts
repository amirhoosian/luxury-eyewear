import "server-only";
import { wcRequest, WcApiError } from "@/lib/woocommerce/client";
import { AppError } from "@/lib/errors/messages";
import type {
  AdminCustomerProfile,
  AdminDiscount,
  AdminOrder,
  AdminProduct,
  AdminProductListPage,
  AdminShippingMethod,
  AdminTaxonomy,
} from "@/types/admin";
import {
  mapAdminCustomer,
  mapAdminDiscount,
  mapAdminOrder,
  mapAdminProduct,
  mapAdminShippingMethod,
  mapAdminTerm,
  mapVariations,
  type WooCoupon,
  type WooCustomer,
  type WooImage,
  type WooOrder,
  type WooProduct,
  type WooTerm,
  type WooVariation,
} from "./mappers";

/**
 * WooCommerce wc/v3 admin surface for the custom ONYX dashboard.
 * Every function maps wc/v3 responses into the existing admin UI types so the
 * premium React panel renders real WooCommerce data unchanged.
 *
 * Auth: caller passes the WordPress user identity (email/id) resolved by the
 * admin guard. wc/v3 itself authenticates with the server-side consumer
 * key/secret; per-user authorization (SUPER_ADMIN vs manager) is enforced by
 * the Next.js admin guard before these functions run.
 */

export type AdminActor = {
  /** WordPress user id (string). */
  id: string;
  email: string;
  /** onyx role: super_admin | manager */
  role: "super_admin" | "manager";
};

const PRODUCT_FIELDS = [
  "id", "name", "slug", "type", "status", "featured", "description", "short_description",
  "sku", "price", "regular_price", "sale_price", "stock_status", "stock_quantity",
  "manage_stock", "categories", "brands", "images", "attributes", "total_sales", "date_created",
].join(",");

/* -------------------------------- products -------------------------------- */

export async function listAdminProducts(
  actor: AdminActor,
  params: { page?: number; perPage?: number; query?: string; status?: string } = {},
): Promise<AdminProductListPage> {
  const perPage = Math.min(Math.max(params.perPage ?? 20, 1), 100);
  const page = Math.max(params.page ?? 1, 1);
  const query: Record<string, string | number> = {
    per_page: perPage,
    page,
    orderby: "date",
    order: "desc",
    _fields: PRODUCT_FIELDS,
  };
  if (params.query?.trim()) query.search = params.query.trim();
  if (params.status && ["publish", "draft", "private", "pending"].includes(params.status)) {
    query.status = params.status;
  }
  const products = await wcRequest<WooProduct[]>("/products", { query, revalidate: 0 });
  const mapped = products.map((row) => mapAdminProduct(row));
  const total = mapped.length;
  return {
    products: mapped,
    total,
    page,
    perPage,
    totalPages: Math.max(Math.ceil(total / perPage), 1),
  };
}

export async function getAdminProduct(actor: AdminActor, id: string): Promise<AdminProduct | null> {
  const product = await wcRequest<WooProduct>(`/products/${encodeURIComponent(id)}`, {
    query: { _fields: PRODUCT_FIELDS },
  });
  if (!product) return null;
  const variations = product.type === "variable"
    ? await wcRequest<WooVariation[]>(`/products/${encodeURIComponent(id)}/variations`, {
        query: { per_page: 100 },
      }).catch(() => [] as WooVariation[])
    : [];
  return mapAdminProduct(product, variations);
}

export type WooProductInput = {
  name: string;
  slug?: string;
  type?: "simple" | "variable";
  status: "publish" | "draft";
  sku: string;
  regular_price: string;
  sale_price?: string | null;
  description?: string | null;
  short_description?: string | null;
  categories?: { id: number }[];
  brands?: { id: number }[];
  images?: { id: number; alt?: string }[];
  manage_stock?: boolean;
  stock_quantity?: number;
  stock_status?: "instock" | "outofstock" | "onbackorder";
  featured?: boolean;
  attributes?: { id?: number; name: string; visible?: boolean; variation?: boolean; options: string[] }[];
};

export async function createAdminProduct(actor: AdminActor, input: WooProductInput): Promise<{ id: number }> {
  const sku = input.sku.trim();
  if (sku) {
    // WooCommerce 9+ stores a SKU lock in the product lookup table. A trashed
    // product keeps its SKU there, so a new product with the same SKU fails
    // with a raw "already present in the lookup table" error. Detect that case
    // before creating anything and return an actionable Persian message.
    const [trashed, active] = await Promise.all([
      wcRequest<WooProduct[]>("/products", {
        query: { sku, status: "trash", per_page: 1 },
        revalidate: 0,
      }).catch(() => [] as WooProduct[]),
      wcRequest<WooProduct[]>("/products", {
        query: { sku, status: "any", per_page: 1 },
        revalidate: 0,
      }).catch(() => [] as WooProduct[]),
    ]);
    if (trashed[0]) {
      throw new AppError(
        `این کد محصول قبلاً برای محصول «${trashed[0].name}» استفاده شده و آن محصول در سطل زباله است. ابتدا محصول قبلی را بازیابی یا برای همیشه حذف کنید، یا کد محصول دیگری انتخاب کنید.`,
        { status: 409, code: "conflict", fields: { sku: "این کد محصول در سطل زباله استفاده شده است." } },
      );
    }
    if (active[0]) {
      throw new AppError(
        `این کد محصول قبلاً برای محصول «${active[0].name}» استفاده شده است. کد محصول دیگری انتخاب کنید.`,
        { status: 409, code: "conflict", fields: { sku: "این کد محصول قبلاً استفاده شده است." } },
      );
    }
  }

  try {
    const created = await wcRequest<WooProduct>("/products", { method: "POST", body: input });
    return { id: created.id };
  } catch (error) {
    throw mapSkuConflict(error);
  }
}

function mapSkuConflict(error: unknown): unknown {
  if (
    error instanceof WcApiError &&
    error.status === 400 &&
    /lookup table|already present/i.test(error.message)
  ) {
    return new AppError(
      "این کد محصول در حال ثبت یا قبلاً استفاده شده است. اگر محصول قبلی در سطل زباله است، ابتدا آن را بازیابی یا حذف کنید.",
      { status: 409, code: "conflict", fields: { sku: "این کد محصول در دسترس نیست." } },
    );
  }
  return error;
}

export async function updateAdminProduct(actor: AdminActor, id: string, input: Partial<WooProductInput>): Promise<AdminProduct> {
  try {
    const updated = await wcRequest<WooProduct>(`/products/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: input,
    });
    const variations = updated.type === "variable"
      ? await wcRequest<WooVariation[]>(`/products/${encodeURIComponent(id)}/variations`, { query: { per_page: 100 } }).catch(() => [])
      : [];
    return mapAdminProduct(updated, variations);
  } catch (error) {
    throw mapSkuConflict(error);
  }
}

/* ---------------------------- product gallery ----------------------------- */

export type WooProductImageInput = { image: string; alt_text_fa?: string | null; alt_text_en?: string | null };
export type WooProductImageUpdate = { id: number; alt?: string };

/**
 * Compute the final WooCommerce gallery for a product without ever deleting an
 * image merely because it was omitted from the payload.
 *
 * - `images` is the gallery submitted by the admin form; it may be partial.
 * - Existing images omitted from a partial payload are appended, not deleted.
 * - Only ids in `removedImageIds` are deleted, and every id is validated
 *   against the product's current images first.
 * - An empty gallery with no explicit removals authorizes no change.
 */
export function planWooProductImages(
  currentImages: WooImage[],
  images: WooProductImageInput[],
  removedImageIds: string[],
): { changed: false } | { changed: true; images: WooProductImageUpdate[] } {
  const currentIds = new Set(currentImages.map((image) => String(image.id)));
  const invalidRemoval = removedImageIds.find((id) => !currentIds.has(id));
  if (invalidRemoval) {
    throw new AppError("تصویر درخواستی برای حذف به این محصول تعلق ندارد.", { status: 403, code: "forbidden" });
  }

  const removed = new Set(removedImageIds);
  const existingById = new Map(currentImages.map((image) => [String(image.id), image]));

  const seen = new Set<string>();
  const desired = images
    .map((image) => {
      const id = Number(image.image);
      const alt = image.alt_text_fa === undefined
        ? existingById.get(String(id))?.alt ?? undefined
        : image.alt_text_fa ?? "";
      return { id, alt };
    })
    .filter((image) => {
      if (!Number.isInteger(image.id) || image.id <= 0) return false;
      const key = String(image.id);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });

  if (desired.length === 0 && removed.size === 0) return { changed: false };

  const desiredIds = new Set(desired.map((image) => String(image.id)));
  const omittedCurrent = currentImages.filter(
    (image) => !desiredIds.has(String(image.id)) && !removed.has(String(image.id)),
  );

  let ordered: WooProductImageUpdate[];
  if (omittedCurrent.length === 0) {
    // Complete payload: honour the submitted order exactly.
    ordered = desired.filter((image) => !removed.has(String(image.id)));
  } else {
    // Partial payload: keep the current gallery (and its main image), then
    // append newly uploaded images at the end.
    const existingDesired = desired.filter((image) => currentIds.has(String(image.id)));
    const newDesired = desired.filter((image) => !currentIds.has(String(image.id)));
    ordered = [
      ...existingDesired,
      ...omittedCurrent.map((image) => ({ id: image.id, alt: image.alt ?? undefined })),
      ...newDesired,
    ].filter((image) => !removed.has(String(image.id)));
  }

  return {
    changed: true,
    images: ordered.map((image) => (image.alt === undefined ? { id: image.id } : { id: image.id, alt: image.alt })),
  };
}

/**
 * Fetch the product's current images and compute the update payload. This
 * performs no writes: the caller sends the result together with the product
 * fields so a failed product update cannot partially destroy the gallery.
 */
export async function resolveAdminProductImages(
  id: string,
  images: WooProductImageInput[],
  removedImageIds: string[],
): Promise<WooProductImageUpdate[] | undefined> {
  const current = await wcRequest<WooProduct>(`/products/${encodeURIComponent(id)}`, {
    query: { _fields: "id,images" },
  });
  const plan = planWooProductImages(current.images ?? [], images, removedImageIds);
  return plan.changed ? plan.images : undefined;
}

export async function archiveAdminProduct(actor: AdminActor, id: string): Promise<void> {
  await wcRequest(`/products/${encodeURIComponent(id)}`, { method: "DELETE", query: { force: false } });
}

export async function adjustStock(actor: AdminActor, id: string, stockQuantity: number): Promise<void> {
  await wcRequest(`/products/${encodeURIComponent(id)}`, {
    method: "PUT",
    body: { manage_stock: true, stock_quantity: stockQuantity },
  });
}

/* ------------------------------- variations ------------------------------- */

export type WooVariationInput = {
  sku?: string;
  regular_price?: string;
  sale_price?: string;
  manage_stock?: boolean;
  stock_quantity?: number;
  attributes?: { name: string; option: string }[];
};

export async function createVariation(actor: AdminActor, productId: string, input: WooVariationInput): Promise<{ id: number }> {
  const created = await wcRequest<WooVariation>(`/products/${encodeURIComponent(productId)}/variations`, {
    method: "POST",
    body: input,
  });
  return { id: created.id };
}

export async function updateVariation(
  actor: AdminActor,
  productId: string,
  variationId: string,
  input: Partial<WooVariationInput>,
): Promise<void> {
  await wcRequest(`/products/${encodeURIComponent(productId)}/variations/${encodeURIComponent(variationId)}`, {
    method: "PUT",
    body: input,
  });
}

export async function deleteVariation(actor: AdminActor, productId: string, variationId: string): Promise<void> {
  await wcRequest(`/products/${encodeURIComponent(productId)}/variations/${encodeURIComponent(variationId)}`, {
    method: "DELETE",
    query: { force: true },
  });
}

/* ------------------------------- taxonomies ------------------------------- */

export async function listCategories(_actor: AdminActor): Promise<AdminTaxonomy[]> {
  const rows = await wcRequest<WooTerm[]>(
    "/products/categories",
    { query: { per_page: 100, hide_empty: false }, revalidate: 0 },
  );
  return rows.map(mapAdminTerm);
}

export async function listBrands(_actor: AdminActor): Promise<AdminTaxonomy[]> {
  const rows = await wcRequest<WooTerm[]>("/products/brands", {
    query: { per_page: 100, hide_empty: false },
    revalidate: 0,
  }).catch(() => []);
  return rows.map(mapAdminTerm);
}

export async function createTerm(actor: AdminActor, kind: "category" | "brand", name: string, slug?: string): Promise<{ id: number }> {
  const endpoint = kind === "category" ? "/products/categories" : "/products/brands";
  const created = await wcRequest<{ id: number }>(endpoint, {
    method: "POST",
    body: { name, slug: slug || undefined },
  });
  return { id: created.id };
}

export async function updateTerm(actor: AdminActor, kind: "category" | "brand", id: number, name: string): Promise<void> {
  const endpoint = kind === "category" ? "/products/categories" : "/products/brands";
  await wcRequest(`${endpoint}/${id}`, { method: "PUT", body: { name } });
}

export async function deleteTerm(actor: AdminActor, kind: "category" | "brand", id: number): Promise<void> {
  const endpoint = kind === "category" ? "/products/categories" : "/products/brands";
  await wcRequest(`${endpoint}/${id}`, { method: "DELETE", query: { force: true } });
}

/* --------------------------------- orders --------------------------------- */

const ORDER_FIELDS = [
  "id", "number", "status", "currency", "total", "subtotal", "discount_total", "shipping_total",
  "customer_id", "billing", "line_items", "coupon_lines", "shipping_lines", "payment_method",
  "payment_method_title", "date_created", "date_paid", "customer_note", "meta_data",
].join(",");

export async function listAdminOrders(
  actor: AdminActor,
  params: { page?: number; perPage?: number; query?: string; status?: string } = {},
): Promise<{ orders: AdminOrder[]; total: number }> {
  const perPage = Math.min(Math.max(params.perPage ?? 20, 1), 100);
  const page = Math.max(params.page ?? 1, 1);
  const query: Record<string, string | number> = { per_page: perPage, page, orderby: "date", order: "desc", _fields: ORDER_FIELDS };
  if (params.query?.trim()) query.search = params.query.trim();
  if (params.status) {
    // ONYX filter values → WooCommerce core statuses. Fulfilment-only stages
    // (shipped/ready) are shown in the list via the derived stage.
    const statusMap: Record<string, string> = {
      pending_payment: "pending",
      payment_review: "on-hold",
      paid: "processing",
      processing: "processing",
      shipped: "processing",
      delivered: "completed",
    };
    query.status = statusMap[params.status] ?? params.status;
  }
  const orders = await wcRequest<WooOrder[]>("/orders", { query });
  return { orders: orders.map(mapAdminOrder), total: orders.length };
}

export async function getAdminOrder(actor: AdminActor, id: string): Promise<AdminOrder | null> {
  const order = await wcRequest<WooOrder>(`/orders/${encodeURIComponent(id)}`, { query: { _fields: ORDER_FIELDS } });
  return order ? mapAdminOrder(order) : null;
}

export async function updateOrderStatus(actor: AdminActor, id: string, status: string): Promise<void> {
  await wcRequest(`/orders/${encodeURIComponent(id)}`, { method: "PUT", body: { status } });
}

export async function addOrderNote(actor: AdminActor, id: string, note: string): Promise<void> {
  await wcRequest(`/orders/${encodeURIComponent(id)}/notes`, { method: "POST", body: { note } });
}

/* -------------------------------- customers ------------------------------- */

export async function listCustomers(actor: AdminActor, search?: string): Promise<AdminCustomerProfile[]> {
  const query: Record<string, string | number> = { per_page: 100, orderby: "registered_date", order: "desc" };
  if (search?.trim()) query.search = search.trim();
  const rows = await wcRequest<WooCustomer[]>("/customers", { query, revalidate: 0 });
  return rows.map(mapAdminCustomer);
}

export async function getCustomer(actor: AdminActor, id: string): Promise<AdminCustomerProfile | null> {
  const row = await wcRequest<WooCustomer>(`/customers/${encodeURIComponent(id)}`);
  return row ? mapAdminCustomer(row) : null;
}

export async function updateCustomer(
  actor: AdminActor,
  id: string,
  input: { first_name?: string; last_name?: string; billing?: Record<string, unknown> },
): Promise<void> {
  await wcRequest(`/customers/${encodeURIComponent(id)}`, { method: "PUT", body: input });
}

/* --------------------------------- coupons -------------------------------- */

const COUPON_FIELDS = [
  "id", "code", "amount", "discount_type", "date_created", "date_expires", "usage_count",
  "usage_limit", "usage_limit_per_user", "minimum_amount", "individual_use",
].join(",");

export async function listCoupons(_actor: AdminActor): Promise<AdminDiscount[]> {
  const rows = await wcRequest<WooCoupon[]>("/coupons", { query: { per_page: 100, _fields: COUPON_FIELDS }, revalidate: 0 });
  return rows.map(mapAdminDiscount);
}

export type WooCouponInput = {
  code: string;
  discount_type: "percent" | "fixed_cart";
  amount: string;
  date_expires?: string | null;
  usage_limit?: number | null;
  usage_limit_per_user?: number | null;
  minimum_amount?: string;
};

export async function createCoupon(actor: AdminActor, input: WooCouponInput): Promise<{ id: number }> {
  const created = await wcRequest<{ id: number }>("/coupons", { method: "POST", body: input });
  return { id: created.id };
}

export async function updateCoupon(actor: AdminActor, id: string, input: Partial<WooCouponInput>): Promise<void> {
  await wcRequest(`/coupons/${encodeURIComponent(id)}`, { method: "PUT", body: input });
}

export async function deleteCoupon(actor: AdminActor, id: string): Promise<void> {
  await wcRequest(`/coupons/${encodeURIComponent(id)}`, { method: "DELETE", query: { force: true } });
}

/* -------------------------------- shipping -------------------------------- */

export async function listShippingMethods(_actor: AdminActor): Promise<AdminShippingMethod[]> {
  // Shipping methods live under zones; return the flat-rate methods of the first zone as a practical default.
  const zones = await wcRequest<{ id: number; name: string }[]>("/shipping/zones", { query: { per_page: 100 } }).catch(() => []);
  const results: AdminShippingMethod[] = [];
  for (const zone of zones) {
    const methods = await wcRequest<{ id: number; method_id: string; method_title: string; settings?: Record<string, { value: string }> }[]>(
      `/shipping/zones/${zone.id}/methods`,
      { query: { per_page: 100 } },
    ).catch(() => []);
    for (const method of methods) {
      const cost = method.settings?.cost?.value ?? "0";
      results.push(mapAdminShippingMethod(method.id, method.method_id, method.method_title, cost));
    }
  }
  return results;
}

/* --------------------------------- reports -------------------------------- */

export type SalesTrendPoint = { date: string; label: string; revenue: number; orders: number };

export type SalesOverview = {
  totalRevenue: string;
  todayRevenue: string;
  monthRevenue: string;
  todayOrders: number;
  monthOrders: number;
  pendingOrders: number;
  averageOrderValue: string;
  ordersByStatus: Record<string, number>;
  salesTrend: SalesTrendPoint[];
  totals: { products: number; orders: number; customers: number };
};

/**
 * Real sales overview computed from WooCommerce orders (no fabricated stats).
 */
export async function getSalesOverview(_actor: AdminActor): Promise<SalesOverview> {
  const orderFields = "id,status,total,date_created";
  const [page1, page2, productsCount, customersCount] = await Promise.all([
    wcRequest<WooOrder[]>("/orders", { query: { per_page: 100, page: 1, _fields: orderFields } }).catch(() => []),
    wcRequest<WooOrder[]>("/orders", { query: { per_page: 100, page: 2, _fields: orderFields } }).catch(() => []),
    wcRequest<WooProduct[]>("/products", { query: { per_page: 1 } }).catch(() => []),
    wcRequest<WooCustomer[]>("/customers", { query: { per_page: 1 } }).catch(() => []),
  ]);

  const orders = [...page1, ...page2];
  const paidStatuses = ["processing", "completed", "on-hold"];
  const paid = orders.filter((order) => paidStatuses.includes(order.status ?? ""));
  const sum = (rows: WooOrder[]) => rows.reduce((total, order) => total + Number(order.total || 0), 0);
  const datePart = (value?: string) => (value ? value.slice(0, 10) : "");

  const now = new Date();
  const todayKey = now.toISOString().slice(0, 10);
  const monthKey = todayKey.slice(0, 7);

  const totalRevenue = sum(paid);
  const todayRevenue = sum(paid.filter((order) => datePart(order.date_created) === todayKey));
  const monthRevenue = sum(paid.filter((order) => datePart(order.date_created).startsWith(monthKey)));
  const todayOrders = orders.filter((order) => datePart(order.date_created) === todayKey).length;
  const monthOrders = orders.filter((order) => datePart(order.date_created).startsWith(monthKey)).length;
  const pendingOrders = orders.filter((order) => ["pending", "on-hold"].includes(order.status ?? "")).length;
  const averageOrderValue = paid.length > 0 ? totalRevenue / paid.length : 0;

  const ordersByStatus: Record<string, number> = {};
  for (const order of orders) {
    const status = order.status ?? "pending";
    ordersByStatus[status] = (ordersByStatus[status] ?? 0) + 1;
  }

  const salesTrend: SalesTrendPoint[] = [];
  for (let offset = 13; offset >= 0; offset -= 1) {
    const day = new Date(now);
    day.setDate(now.getDate() - offset);
    const key = day.toISOString().slice(0, 10);
    const dayOrders = orders.filter((order) => datePart(order.date_created) === key);
    salesTrend.push({
      date: key,
      label: new Intl.DateTimeFormat("fa-IR", { month: "short", day: "numeric" }).format(day),
      revenue: sum(dayOrders.filter((order) => paidStatuses.includes(order.status ?? ""))),
      orders: dayOrders.length,
    });
  }

  return {
    totalRevenue: totalRevenue.toFixed(2),
    todayRevenue: todayRevenue.toFixed(2),
    monthRevenue: monthRevenue.toFixed(2),
    todayOrders,
    monthOrders,
    pendingOrders,
    averageOrderValue: averageOrderValue.toFixed(2),
    ordersByStatus,
    salesTrend,
    totals: { products: productsCount.length, orders: orders.length, customers: customersCount.length },
  };
}

/* -------------------------------- settings -------------------------------- */

export async function getStoreSettings(_actor: AdminActor): Promise<{ key: string; value: unknown }[]> {
  // WooCommerce general settings (store address, contact, currency).
  const general = await wcRequest<import("./mappers").WooSettingsValue[]>("/settings/general", { revalidate: 0 }).catch(() => []);
  return general.map((setting) => ({ key: setting.id, value: setting.value }));
}

export async function updateStoreSettings(actor: AdminActor, values: Record<string, string>): Promise<void> {
  const general = await wcRequest<import("./mappers").WooSettingsValue[]>("/settings/general", { revalidate: 0 }).catch(() => []);
  for (const [id, value] of Object.entries(values)) {
    if (!general.some((setting) => setting.id === id)) continue;
    await wcRequest(`/settings/general/${encodeURIComponent(id)}`, { method: "PUT", body: { value } });
  }
}

/* ------------------------------ media upload ------------------------------ */

/**
 * Upload an image to the WordPress Media Library via the REST API.
 *
 * The core `wp/v2/media` endpoint authenticates a WordPress user, not a
 * WooCommerce consumer key/secret. Use the admin's existing `onyx_at` session
 * JWT as a Bearer token; the ONYX headless-auth mu-plugin resolves it to the
 * WordPress user (the owner is an administrator with `upload_files`).
 */
export async function uploadMedia(file: File, token: string): Promise<{ id: number; src: string }> {
  const { wordpressInternalUrl } = await import("@/lib/woocommerce/env");
  const url = `${wordpressInternalUrl()}/wp-json/wp/v2/media`;
  const form = new FormData();
  form.set("file", file, file.name);
  const response = await fetch(url, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: form,
    signal: AbortSignal.timeout(120000),
  }).catch(() => null);
  if (!response || !response.ok) {
    const payload = (await response?.json().catch(() => null)) as { message?: string } | null;
    throw new Error(payload?.message ?? "آپلود فایل ناموفق بود.");
  }
  const payload = (await response.json().catch(() => null)) as { id?: number; source_url?: string } | null;
  if (!payload?.id || !payload.source_url) throw new Error("پاسخ آپلود نامعتبر بود.");
  return { id: payload.id, src: payload.source_url };
}

export type { AdminActor as WooAdminActor };
export { mapVariations };