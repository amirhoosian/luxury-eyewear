import "server-only";
import { directusRequest } from "@/lib/directus/server";
import { AppError } from "@/lib/errors/messages";
import type { AdminContext } from "@/lib/admin/session";
import type {
  AdminDiscount,
  AdminOrder,
  AdminProduct,
  AdminProductListPage,
  AdminShippingMethod,
  AdminTaxonomy,
} from "@/types/admin";

/**
 * لایهٔ خواندن/نوشتن دادهٔ پنل مدیریت روی Directus REST.
 * همهٔ فراخوانی‌ها با توکن نشست مدیر انجام می‌شود و Directus خودِ
 * مجوزهای نقش (مالک/مدیر فروشگاه) را اعمال می‌کند؛ این لایه فقط
 * فیلدها را به قرارداد بک‌اند محدود می‌کند.
 */

export type ListParams = { page?: number; perPage?: number; query?: string; status?: string };

function paging(params: ListParams, defaultPerPage: number): { limit: number; page: number } {
  const perPage = Math.min(Math.max(params.perPage ?? defaultPerPage, 1), 100);
  const page = Math.max(params.page ?? 1, 1);
  return { limit: perPage, page };
}

/* ---------------------------------- محصولات --------------------------------- */

const productFields = [
  "id", "slug", "name_fa", "name_en", "description_fa", "description_en", "sku", "price", "sale_price",
  "stock_quantity", "availability", "is_featured", "status", "date_created",
  "frame_material", "frame_shape", "lens_type", "lens_color", "frame_color", "target_audience",
  "main_image",
  "brand_id.id", "brand_id.slug", "brand_id.name_fa",
  "category_id.id", "category_id.slug", "category_id.name_fa",
  "images.id", "images.image", "images.sort", "images.alt_text_fa", "images.alt_text_en", "images.is_main",
  "variants.id", "variants.sku", "variants.name_fa", "variants.name_en", "variants.price", "variants.sale_price", "variants.stock_quantity",
].join(",");

type RawProduct = Omit<AdminProduct, "images" | "variants"> & {
  images?: AdminProduct["images"];
  variants?: AdminProduct["variants"];
};

function normalizeProduct(row: RawProduct): AdminProduct {
  return {
    ...row,
    images: (row.images ?? []).slice().sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0)),
    variants: row.variants ?? [],
  };
}

export async function listAdminProducts(
  token: string,
  params: ListParams = {},
): Promise<AdminProductListPage> {
  const { limit, page } = paging(params, 20);
  const search = new URLSearchParams({
    fields: productFields,
    sort: "-date_created",
    limit: String(limit),
    page: String(page),
    meta: "filter_count",
  });
  if (params.query?.trim()) search.set("search", params.query.trim());
  if (params.status && ["published", "draft", "archived"].includes(params.status)) {
    search.set("filter[status][_eq]", params.status);
  }
  const response = await directusRequest<{ data: RawProduct[]; meta?: { filter_count?: number } }>(
    `/items/products?${search.toString()}`,
    { token },
  );
  const total = response.meta?.filter_count ?? response.data.length;
  return {
    products: response.data.map(normalizeProduct),
    total,
    page,
    perPage: limit,
    totalPages: Math.max(Math.ceil(total / limit), 1),
  };
}

export async function getAdminProduct(token: string, id: string): Promise<AdminProduct | null> {
  const response = await directusRequest<{ data: RawProduct | null }>(
    `/items/products/${encodeURIComponent(id)}?fields=${productFields}`,
    { token },
  );
  return response.data ? normalizeProduct(response.data) : null;
}

/** فیلدهای مجاز به‌روزرسانی محصول؛ مدیر فروشگاه اجازهٔ تغییر موجودی مستقیم ندارد. */
const OWNER_PRODUCT_FIELDS = [
  "name_fa", "name_en", "description_fa", "description_en", "slug", "sku", "price", "sale_price",
  "stock_quantity", "availability", "is_featured", "status",
  "frame_material", "frame_shape", "lens_type", "lens_color", "frame_color", "target_audience",
  "brand_id", "category_id", "main_image",
] as const;

const MANAGER_PRODUCT_FIELDS = OWNER_PRODUCT_FIELDS.filter((field) => field !== "stock_quantity");

export function sanitizeProductPayload(role: AdminContext["role"], payload: Record<string, unknown>): Record<string, unknown> {
  const allowed = role === "owner" ? OWNER_PRODUCT_FIELDS : MANAGER_PRODUCT_FIELDS;
  const clean: Record<string, unknown> = {};
  for (const field of allowed) {
    if (field in payload) clean[field] = payload[field];
  }
  return clean;
}

/**
 * آپلود/مرتب‌سازی تصاویر گالری محصول.
 *
 * قرارداد حذف: تصاویر هرگز صرفاً به‌دلیل نبودن در آرایهٔ ارسالی حذف نمی‌شوند.
 * فقط شناسه‌های صریح موجود در `removedImageIds` حذف می‌شوند و پیش از حذف،
 * تعلق هر شناسه به همین محصول بررسی می‌شود. تصاویرِ ارسال‌نشده (partial
 * payload) حفظ می‌شوند.
 */
export async function replaceProductImages(
  token: string,
  productId: number,
  images: { image: string; alt_text_fa?: string | null; alt_text_en?: string | null }[],
  removedImageIds: string[] = [],
): Promise<void> {
  const existingResponse = await directusRequest<
    { data: { id: number; image: string; alt_text_fa?: string | null; alt_text_en?: string | null; is_main?: boolean | null }[] }
  >(
    `/items/product_images?filter[product_id][_eq]=${productId}&fields=id,image,alt_text_fa,alt_text_en,is_main&limit=-1`,
    { token },
  );
  const existing = existingResponse.data;
  const existingIds = new Set(existing.map((row) => row.image));

  // Ownership validation: never delete an image that belongs to another product.
  const invalidRemoval = removedImageIds.find((id) => !existingIds.has(id));
  if (invalidRemoval) {
    throw new AppError("تصویر درخواستی برای حذف به این محصول تعلق ندارد.", { status: 403, code: "forbidden" });
  }

  // Nothing to do: an empty payload with no explicit removals preserves the gallery.
  if (images.length === 0 && removedImageIds.length === 0) return;

  const removed = new Set(removedImageIds);
  const existingMap = new Map(existing.map((row) => [row.image, row]));
  const retained = new Set<number>();

  for (const [index, image] of images.entries()) {
    if (removed.has(image.image)) continue;
    const body = {
      sort: index + 1,
      alt_text_fa: image.alt_text_fa ?? null,
      alt_text_en: image.alt_text_en ?? null,
      is_main: index === 0,
    };
    const row = existingMap.get(image.image);
    if (row) {
      await directusRequest(`/items/product_images/${row.id}`, { token, method: "PATCH", body });
      retained.add(row.id);
    } else {
      await directusRequest("/items/product_images", {
        token,
        method: "POST",
        body: { product_id: productId, image: image.image, ...body },
      });
    }
  }

  // Omitted images are preserved. When a new main image is submitted, clear the
  // stale main flag so the gallery keeps exactly one main image.
  if (images.length > 0) {
    for (const row of existing) {
      if (!retained.has(row.id) && !removed.has(row.image) && row.is_main) {
        await directusRequest(`/items/product_images/${row.id}`, {
          token,
          method: "PATCH",
          body: { is_main: false },
        });
      }
    }
  }

  // Delete only explicitly requested images (already ownership-validated).
  for (const row of existing) {
    if (removed.has(row.image)) {
      await directusRequest(`/items/product_images/${row.id}`, { token, method: "DELETE" });
    }
  }
}

/* ------------------------------ دسته‌بندی و برند ----------------------------- */

type TaxonomyRow = { id: number; slug: string; name_fa: string; name_en: string | null; status: "published" | "draft" | "archived" };

async function taxonomyWithCounts(
  token: string,
  collection: "categories" | "brands",
  foreignKey: "category_id" | "brand_id",
): Promise<AdminTaxonomy[]> {
  const [rows, counts] = await Promise.all([
    directusRequest<{ data: TaxonomyRow[] }>(`/items/${collection}?fields=id,slug,name_fa,name_en,status&sort=name_fa&limit=-1`, { token }),
    directusRequest<{ data: Record<string, unknown>[] }>(
      `/items/products?filter[status][_eq]=published&fields=${foreignKey}.id&limit=-1`,
      { token },
    ),
  ]);
  const countMap = new Map<number, number>();
  for (const row of counts.data) {
    const id = (row[foreignKey] as { id: number } | null)?.id;
    if (id) countMap.set(id, (countMap.get(id) ?? 0) + 1);
  }
  return rows.data.map((row) => ({ ...row, productCount: countMap.get(row.id) ?? 0 }));
}

export function listCategories(token: string): Promise<AdminTaxonomy[]> {
  return taxonomyWithCounts(token, "categories", "category_id");
}

export function listBrands(token: string): Promise<AdminTaxonomy[]> {
  return taxonomyWithCounts(token, "brands", "brand_id");
}

/* ---------------------------------- سفارش‌ها --------------------------------- */

const orderListFields = [
  "id", "order_number", "status", "currency", "subtotal", "discount_total", "shipping_total", "total",
  "date_created", "paid_at",
  "user_id",
  "discount_id.code", "shipping_method_id.name_fa",
  "items.id", "items.quantity",
].join(",");

const orderDetailFields = [
  "id", "order_number", "status", "currency", "subtotal", "discount_total", "shipping_total", "total",
  "date_created", "paid_at", "shipping_address_snapshot",
  "user_id",
  "discount_id.code", "shipping_method_id.name_fa",
  "items.id", "items.product_id", "items.product_name_fa", "items.product_name_en", "items.sku", "items.quantity", "items.unit_price", "items.line_total",
  "payments.id", "payments.payment_type", "payments.status", "payments.amount", "payments.currency", "payments.transfer_date", "payments.reference_number", "payments.receipt_file_id", "payments.rejection_reason", "payments.submitted_at", "payments.reviewed_at",
  "shipments.id", "shipments.carrier_name", "shipments.tracking_number", "shipments.status", "shipments.shipped_at", "shipments.delivered_at",
  "refunds.id", "refunds.amount", "refunds.reason", "refunds.status", "refunds.rejection_reason", "refunds.processed_at",
].join(",");

type RawOrder = Omit<AdminOrder, "customer"> & {
  user_id: string | null;
  items?: AdminOrder["items"];
  payments?: AdminOrder["payments"];
  shipments?: AdminOrder["shipments"];
  refunds?: AdminOrder["refunds"];
};

/**
 * اطلاعات مشتری برای سفارش‌ها: مالک می‌تواند مستقیم directus_users را بخواند؛
 * مدیر فروشگاه فقط پروفایل مشتری را می‌بیند (ایمیل برای او پنهان می‌ماند).
 */
async function attachCustomers(token: string, role: AdminContext["role"], orders: RawOrder[]): Promise<AdminOrder[]> {
  const userIds = [...new Set(orders.map((order) => order.user_id).filter((id): id is string => Boolean(id)))];
  if (userIds.length === 0) return orders.map((order) => ({ ...order, customer: null }));

  const search = new URLSearchParams({
    "filter[user_id][_in]": userIds.join(","),
    fields: "id,user_id,first_name,last_name,phone",
    limit: "-1",
  });
  const profiles = await directusRequest<{ data: { id: number; user_id: string; first_name: string; last_name: string; phone: string | null }[] }>(
    `/items/customer_profiles?${search.toString()}`,
    { token },
  );
  const byUser = new Map(profiles.data.map((row) => [row.user_id, row]));

  const emails = new Map<string, string>();
  if (role === "owner") {
    const users = await directusRequest<{ data: { id: string; email: string }[] | null }>(
      `/users?filter[id][_in]=${userIds.join(",")}&fields=id,email&limit=-1`,
      { token },
    ).catch(() => null);
    if (users?.data) for (const user of users.data) emails.set(user.id, user.email);
  }

  return orders.map(({ user_id, ...rest }) => {
    const profile = user_id ? byUser.get(user_id) : undefined;
    const customer = profile
      ? {
          userId: profile.user_id,
          name: [profile.first_name, profile.last_name].filter(Boolean).join(" "),
          phone: profile.phone,
          email: emails.get(profile.user_id) ?? null,
        }
      : null;
    return { ...rest, customer };
  });
}

export async function listAdminOrders(token: string, role: AdminContext["role"], params: ListParams = {}): Promise<{ orders: AdminOrder[]; total: number }> {
  const { limit, page } = paging(params, 20);
  const search = new URLSearchParams({
    fields: orderListFields,
    sort: "-date_created",
    limit: String(limit),
    page: String(page),
    meta: "filter_count",
  });
  if (params.status) search.set("filter[status][_eq]", params.status);
  if (params.query?.trim()) search.set("filter[order_number][_contains]", params.query.trim());
  const response = await directusRequest<{ data: RawOrder[]; meta?: { filter_count?: number } }>(
    `/items/orders?${search.toString()}`,
    { token },
  );
  const orders = await attachCustomers(token, role, response.data);
  return { orders, total: response.meta?.filter_count ?? orders.length };
}

export async function getAdminOrder(token: string, role: AdminContext["role"], id: string): Promise<AdminOrder | null> {
  const response = await directusRequest<{ data: RawOrder | null }>(
    `/items/orders/${encodeURIComponent(id)}?fields=${orderDetailFields}`,
    { token },
  );
  if (!response.data) return null;
  const [order] = await attachCustomers(token, role, [response.data]);
  return order;
}

/* --------------------------------- تخفیف‌ها ---------------------------------- */

const discountFields = "id,code,discount_type,value,minimum_order_value,starts_at,expires_at,usage_limit,usage_count,per_customer_limit,active";

export async function listDiscounts(token: string): Promise<AdminDiscount[]> {
  const response = await directusRequest<{ data: AdminDiscount[] }>(
    `/items/discounts?fields=${discountFields}&sort=-active,-id&limit=-1`,
    { token },
  );
  return response.data;
}

/* ------------------------------ روش‌های ارسال -------------------------------- */

export async function listShippingMethods(token: string): Promise<AdminShippingMethod[]> {
  const response = await directusRequest<{ data: AdminShippingMethod[] }>(
    "/items/shipping_methods?fields=id,code,name_fa,name_en,cost,estimated_days,active&sort=cost&limit=-1",
    { token },
  );
  return response.data;
}
