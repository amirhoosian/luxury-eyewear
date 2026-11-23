/**
 * سرویس سمت مرورگر برای پنل مدیریت: همهٔ درخواست‌ها به Route Handlerهای
 * هم‌مبدأ /api/admin/* می‌روند؛ توکن‌ها هرگز در مرورگر دیده نمی‌شوند.
 */

import type {
  AdminAnnouncement,
  AdminCustomerProfile,
  AdminDiscount,
  AdminManager,
  AdminMessage,
  AdminMessageListPage,
  AdminOrder,
  AdminPaymentMethod,
  AdminPaymentQueueItem,
  AdminProduct,
  AdminProductListPage,
  AdminReview,
  AdminShippingMethod,
  AdminTaxonomy,
  BrandVideoConfig,
  DashboardData,
  TelegramSettings,
  TelegramTestResult,
} from "@/types/admin";
import type { SupportConversation, SupportConversationListPage } from "@/types/support";
import type { ShippingZone } from "@/lib/shipping/types";

export class AdminApiError extends Error {
  readonly status: number;
  readonly code?: string;
  readonly requestId?: string;
  readonly fields?: Record<string, string>;
  constructor(
    status: number,
    message: string,
    code?: string,
    requestId?: string,
    fields?: Record<string, string>,
  ) {
    super(message);
    this.status = status;
    this.code = code;
    this.requestId = requestId;
    this.fields = fields;
  }
}

type QueryParams = Record<string, string | number | undefined>;

function buildQuery(params: QueryParams = {}): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") search.set(key, String(value));
  }
  const query = search.toString();
  return query ? `?${query}` : "";
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, { cache: "no-store", ...init });
  const payload: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const record = payload && typeof payload === "object" ? (payload as Record<string, unknown>) : {};
    const message =
      typeof record.message === "string" && record.message.trim()
        ? record.message
        : "درخواست ناموفق بود.";
    const fields =
      record.fields && typeof record.fields === "object"
        ? Object.fromEntries(
            Object.entries(record.fields as Record<string, unknown>).filter(
              (entry): entry is [string, string] => typeof entry[1] === "string",
            ),
          )
        : undefined;
    throw new AdminApiError(
      response.status,
      message,
      typeof record.code === "string" ? record.code : undefined,
      typeof record.requestId === "string" ? record.requestId : undefined,
      fields,
    );
  }
  return payload as T;
}

const jsonInit = (method: string, body: unknown): RequestInit => ({
  method,
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

/* -------------------------------- نشست مدیر -------------------------------- */

export type AdminSessionInfo = { name: string; email: string; role: "owner" | "manager" };

export const getAdminSession = () => request<AdminSessionInfo>("/api/admin/session");

/* --------------------------------- داشبورد --------------------------------- */

export const getDashboard = () => request<DashboardData>("/api/admin/dashboard");

/* --------------------------------- محصولات --------------------------------- */

export type ProductPayload = Record<string, unknown> & {
  images?: { image: string; alt_text_fa?: string | null; alt_text_en?: string | null }[];
};

export const listProducts = (params: QueryParams) =>
  request<AdminProductListPage>(`/api/admin/products${buildQuery(params)}`);

export const getProduct = (id: string) => request<AdminProduct>(`/api/admin/products/${id}`);

export const createProduct = (payload: ProductPayload) =>
  request<{ id: number }>("/api/admin/products", jsonInit("POST", payload));

export const updateProduct = (id: string | number, payload: ProductPayload) =>
  request<AdminProduct>(`/api/admin/products/${id}`, jsonInit("PATCH", payload));

export const archiveProduct = (id: string | number) =>
  request<{ archived: boolean }>(`/api/admin/products/${id}`, { method: "DELETE" });

export const uploadImage = async (file: File): Promise<{ fileId: string; url?: string }> => {
  const form = new FormData();
  form.set("file", file);
  const response = await fetch("/api/admin/uploads", { method: "POST", body: form });
  const payload: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const message = payload && typeof payload === "object" && "message" in payload
      ? String((payload as { message?: string }).message)
      : "آپلود فایل ناموفق بود.";
    throw new AdminApiError(response.status, message);
  }
  return payload as { fileId: string; url?: string };
};

export const adjustInventory = (body: { product_id: number; variant_id?: number | null; quantity_change: number; reason: string }) =>
  request<{ data: unknown }>("/api/admin/inventory/adjustments", jsonInit("POST", body));

/* ----------------------------- دسته‌بندی و برند ----------------------------- */

export const getTaxonomies = () => request<{ categories: AdminTaxonomy[]; brands: AdminTaxonomy[] }>("/api/admin/taxonomies");

export type TaxonomyInput = { kind: "category" | "brand"; name_fa: string; name_en?: string | null; slug?: string; status?: string };

export const createTaxonomy = (input: TaxonomyInput) => request<{ id: number }>("/api/admin/taxonomies", jsonInit("POST", input));

export const updateTaxonomy = (id: number | string, input: TaxonomyInput) =>
  request<{ updated: boolean }>(`/api/admin/taxonomies/${id}`, jsonInit("PATCH", input));

export const deleteTaxonomy = (id: number | string, kind: "category" | "brand") =>
  request<{ deleted: boolean }>(`/api/admin/taxonomies/${id}?kind=${kind}`, { method: "DELETE" });

/* --------------------------------- سفارش‌ها --------------------------------- */

export const listOrders = (params: QueryParams) =>
  request<{ orders: AdminOrder[]; total: number }>(`/api/admin/orders${buildQuery(params)}`);

export const getOrder = (id: string | number) => request<AdminOrder>(`/api/admin/orders/${id}`);

export const transitionOrder = (id: string | number, status: string) =>
  request<{ data: unknown }>(`/api/admin/orders/${id}/transition`, jsonInit("POST", { status }));

export const createShipment = (id: string | number, body: { carrier_name: string; tracking_number: string }) =>
  request<{ data: unknown }>(`/api/admin/orders/${id}/shipments`, jsonInit("POST", body));

export const getPaymentQueue = () => request<{ data: AdminPaymentQueueItem[] }>("/api/admin/payments/queue");

export const reviewPayment = (id: number | string, decision: "approve" | "reject", rejectionReason?: string) =>
  request<{ data: unknown }>(`/api/admin/payments/${id}/review`, jsonInit("POST", { decision, rejection_reason: rejectionReason }));

/* --------------------------------- مشتریان --------------------------------- */

export const listCustomers = (query?: string) =>
  request<{ customers: AdminCustomerProfile[] }>(`/api/admin/customers${buildQuery({ q: query })}`);

export const getCustomer = (id: string | number) => request<AdminCustomerProfile>(`/api/admin/customers/${id}`);

/* --------------------------------- دیدگاه‌ها --------------------------------- */

export const listReviews = (status?: string) =>
  request<{ reviews: AdminReview[] }>(`/api/admin/reviews${buildQuery({ status })}`);

export const setReviewStatus = (id: number | string, status: "published" | "rejected" | "pending") =>
  request<{ updated: boolean }>(`/api/admin/reviews/${id}`, jsonInit("PATCH", { status }));

export const deleteReview = (id: number | string) =>
  request<{ deleted: boolean }>(`/api/admin/reviews/${id}`, { method: "DELETE" });

/* --------------------------------- تخفیف‌ها --------------------------------- */

export type DiscountPayload = {
  code?: string;
  discount_type: "percentage" | "fixed";
  value: string | number;
  minimum_order_value?: string | number | null;
  starts_at?: string | null;
  expires_at?: string | null;
  usage_limit?: number | null;
  per_customer_limit?: number | null;
  active?: boolean;
};

export const listDiscounts = () => request<{ discounts: AdminDiscount[] }>("/api/admin/discounts");
export const createDiscount = (payload: DiscountPayload) => request<{ id: number }>("/api/admin/discounts", jsonInit("POST", payload));
export const updateDiscount = (id: number | string, payload: Partial<DiscountPayload>) =>
  request<{ updated: boolean }>(`/api/admin/discounts/${id}`, jsonInit("PATCH", payload));
export const deleteDiscount = (id: number | string) =>
  request<{ deleted: boolean }>(`/api/admin/discounts/${id}`, { method: "DELETE" });

/* ------------------------------- روش‌های ارسال ------------------------------- */

export type ShippingMethodPayload = {
  zone_id?: number;
  method_id?: string;
  name_fa: string;
  name_en?: string;
  description?: string | null;
  cost: string | number;
  free_shipping_threshold?: string | number | null;
  estimated_days?: string | null;
  active?: boolean;
  default?: boolean;
  sort_order?: number | null;
  regions?: string[] | string | null;
};

export const listShippingMethods = () =>
  request<{ methods: AdminShippingMethod[]; zones: ShippingZone[] }>("/api/admin/shipping-methods");
export const createShippingMethod = (payload: ShippingMethodPayload) =>
  request<{ id: number; zone_id: number }>("/api/admin/shipping-methods", jsonInit("POST", payload));
export const updateShippingMethod = (id: number | string, payload: Partial<ShippingMethodPayload>) =>
  request<{ updated: boolean }>(`/api/admin/shipping-methods/${id}`, jsonInit("PATCH", payload));
export const deleteShippingMethod = (id: number | string, zoneId?: number) =>
  request<{ deleted: boolean }>(
    `/api/admin/shipping-methods/${id}${zoneId === undefined ? "" : `?zone_id=${zoneId}`}`,
    { method: "DELETE" },
  );
export const seedDefaultShippingMethods = () =>
  request<{ created: number; skipped: boolean; zone_id: number; names: string[] }>(
    "/api/admin/shipping-methods/seed-defaults",
    jsonInit("POST", {}),
  );

/* ------------------------------ مدیران فروشگاه ------------------------------ */

export const listManagers = () =>
  request<{ managers: AdminManager[] }>("/api/admin/managers");

export const createManager = (body: { email: string; password: string; first_name?: string; last_name?: string }) =>
  request<{ id: string }>("/api/admin/managers", jsonInit("POST", body));

export const setManagerStatus = (id: string, status: "active" | "suspended") =>
  request<{ updated: boolean }>(`/api/admin/managers/${id}`, jsonInit("PATCH", { status }));

/* --------------------------- تنظیمات و روش‌های پرداخت --------------------------- */

export const getStoreSettings = () => request<{ settings: { key: string; value: unknown }[] }>("/api/admin/store-settings");
export const saveStoreSettings = (settings: Record<string, string>) =>
  request<{ updated: boolean }>("/api/admin/store-settings", jsonInit("PATCH", { settings }));
export const listPaymentMethods = () => request<{ methods: AdminPaymentMethod[] }>("/api/admin/payment-methods");

/* ------------------------------- ویدیوی برند ------------------------------ */

export type BrandVideoInput = {
  action: "save" | "reset";
  enabled?: boolean;
  title?: string;
  description?: string;
  video_url?: string;
  poster_url?: string;
};

export const getBrandVideoSettings = () => request<{ config: BrandVideoConfig }>("/api/admin/brand-video");
export const saveBrandVideoSettings = (input: BrandVideoInput) =>
  request<{ config: BrandVideoConfig }>("/api/admin/brand-video", jsonInit("POST", input));

export const uploadMedia = async (file: File): Promise<{ fileId: string; url: string }> => {
  const form = new FormData();
  form.set("file", file);
  const response = await fetch("/api/admin/uploads", { method: "POST", body: form });
  const payload: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const message = payload && typeof payload === "object" && "message" in payload
      ? String((payload as { message?: string }).message)
      : "آپلود فایل ناموفق بود.";
    throw new AdminApiError(response.status, message);
  }
  return payload as { fileId: string; url: string };
};

/* ------------------------------ پیام‌های مشتریان ------------------------------ */

export const listMessages = (params: QueryParams) =>
  request<AdminMessageListPage>(`/api/admin/messages${buildQuery(params)}`);

export const getMessage = (id: string) => request<AdminMessage>(`/api/admin/messages/${id}`);

export const updateMessage = (
  id: string,
  patch: { status?: string; assignee?: number | string | null; read?: boolean },
) => request<AdminMessage>(`/api/admin/messages/${id}`, jsonInit("PATCH", patch));

export const replyMessage = (id: string, body: string) =>
  request<AdminMessage>(`/api/admin/messages/${id}`, jsonInit("POST", { body }));

/* -------------------------------- اعلان‌ها -------------------------------- */

export const listAnnouncements = () => request<{ announcements: AdminAnnouncement[] }>("/api/admin/announcements");

export type AnnouncementPayload = {
  title: string;
  message: string;
  image?: string | null;
  link?: string | null;
  link_text?: string | null;
  priority?: number;
  style?: "default" | "urgent" | "promo";
  published?: boolean;
  starts_at?: string | null;
  ends_at?: string | null;
};

export const createAnnouncement = (payload: AnnouncementPayload) =>
  request<AdminAnnouncement>("/api/admin/announcements", jsonInit("POST", payload));

export const updateAnnouncement = (id: string, payload: Partial<AnnouncementPayload>) =>
  request<AdminAnnouncement>(`/api/admin/announcements/${id}`, jsonInit("PATCH", payload));

export const deleteAnnouncement = (id: string) =>
  request<{ deleted: boolean }>(`/api/admin/announcements/${id}`, { method: "DELETE" });

/* --------------------------------- تلگرام --------------------------------- */

export const getTelegramSettings = () => request<TelegramSettings>("/api/admin/telegram");

export const saveTelegramToken = (token: string) =>
  request<TelegramSettings>("/api/admin/telegram", jsonInit("POST", { action: "save", token }));

export const toggleTelegram = (enabled: boolean) =>
  request<TelegramSettings>("/api/admin/telegram", jsonInit("POST", { action: "toggle", enabled }));

export const testTelegram = () =>
  request<TelegramTestResult>("/api/admin/telegram", jsonInit("POST", { action: "test" }));

/* ------------------------------ پشتیبانی زنده ------------------------------ */

export const listSupportConversations = (params: QueryParams) =>
  request<SupportConversationListPage>(`/api/admin/support/conversations${buildQuery(params)}`);

export const getSupportConversation = (id: string) =>
  request<SupportConversation>(`/api/admin/support/conversations/${id}`);

export const replySupportConversation = (id: string, body: string) =>
  request<SupportConversation>(
    `/api/admin/support/conversations/${id}/reply`,
    jsonInit("POST", { body }),
  );

export const updateSupportConversation = (
  id: string,
  patch: { status?: string; assignee?: number | null },
) =>
  request<SupportConversation>(
    `/api/admin/support/conversations/${id}`,
    jsonInit("PATCH", patch),
  );
