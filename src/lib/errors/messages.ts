/**
 * Client-safe error model shared by the storefront and admin UI.
 *
 * Backend errors are mapped to stable codes and accurate Persian messages.
 * Technical details stay server-side; users get what failed and what to do.
 */

export type ErrorCode =
  | "validation"
  | "auth"
  | "forbidden"
  | "not_found"
  | "conflict"
  | "business_rule"
  | "network"
  | "timeout"
  | "shipping"
  | "payment"
  | "server"
  | "unknown";

export type ErrorDetails = Record<string, string | undefined>;

export class AppError extends Error {
  readonly status: number;
  readonly code: ErrorCode;
  readonly fields?: ErrorDetails;
  readonly backendCode?: string;

  constructor(
    message: string,
    options: { status?: number; code?: ErrorCode; fields?: ErrorDetails; backendCode?: string; cause?: unknown } = {},
  ) {
    super(message, { cause: options.cause });
    this.name = "AppError";
    this.status = options.status ?? 502;
    this.code = options.code ?? "server";
    this.fields = options.fields;
    this.backendCode = options.backendCode;
  }
}

export function createRequestId(): string {
  try {
    return crypto.randomUUID();
  } catch {
    return `req_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
  }
}

const MESSAGES: Record<string, string> = {
  // Network / transport
  network: "ارتباط با سرور برقرار نشد؛ اتصال اینترنت را بررسی کنید و دوباره تلاش کنید.",
  timeout: "پاسخ سرور زمان زیادی برد؛ اتصال را بررسی کنید و دوباره تلاش کنید.",
  // Auth
  auth: "برای این عملیات باید وارد حساب شوید.",
  forbidden: "دسترسی به این عملیات مجاز نیست.",
  not_found: "مورد درخواستی یافت نشد.",
  conflict: "این عملیات با وضعیت فعلی فروشگاه سازگار نیست؛ صفحه را به‌روزرسانی کنید.",
  // Cart / product
  out_of_stock: "این محصول در حال حاضر موجود نیست.",
  insufficient_stock: "تعداد انتخاب‌شده بیشتر از موجودی محصول است.",
  cart_changed: "سبد خرید شما تغییر کرده است؛ صفحه را به‌روزرسانی کنید.",
  cart_empty: "سبد خرید شما خالی است.",
  invalid_product: "محصول انتخاب‌شده معتبر نیست.",
  // Shipping
  shipping_required: "روش ارسال را انتخاب کنید.",
  shipping_unavailable: "برای آدرس انتخاب‌شده روش ارسال فعالی وجود ندارد.",
  shipping_invalid: "روش ارسال انتخاب‌شده معتبر نیست.",
  shipping_price_unavailable: "هزینهٔ ارسال این روش هنوز تعیین نشده است؛ پس از ثبت سفارش هماهنگ می‌شود.",
  // Address
  address_required: "لطفاً آدرس تحویل سفارش را وارد کنید.",
  address_invalid: "آدرس تحویل واردشده معتبر نیست.",
  phone_required: "لطفاً شماره موبایل را وارد کنید.",
  phone_invalid: "شماره موبایل واردشده معتبر نیست.",
  postal_invalid: "کد پستی واردشده معتبر نیست.",
  location_permission: "دسترسی به موقعیت مکانی داده نشد؛ می‌توانید آدرس را دستی وارد کنید.",
  location_unavailable: "موقعیت مکانی دستگاه در دسترس نیست؛ می‌توانید آدرس را دستی وارد کنید.",
  location_timeout: "یافتن موقعیت مکانی زمان زیادی برد؛ می‌توانید آدرس را دستی وارد کنید.",
  // Payment / order
  payment_failed: "پرداخت انجام نشد؛ وضعیت سفارش را بررسی کنید و در صورت نیاز دوباره تلاش کنید.",
  payment_uncertain: "وضعیت پرداخت قطعی نیست؛ پیش از پرداخت دوباره، وضعیت سفارش را بررسی کنید.",
  order_failed: "ثبت سفارش انجام نشد؛ لطفاً دوباره تلاش کنید.",
  order_exists: "سفارش شما قبلاً ثبت شده است؛ از تکرار ثبت سفارش خودداری کنید.",
  server: "این عملیات انجام نشد. لطفاً دوباره تلاش کنید.",
};

const BACKEND_CODE_MAP: Record<string, { code: ErrorCode; key: string }> = {
  woocommerce_rest_cart_invalid_product: { code: "business_rule", key: "out_of_stock" },
  woocommerce_rest_cart_invalid_key: { code: "conflict", key: "cart_changed" },
  woocommerce_rest_cart_missing_rate_id: { code: "validation", key: "shipping_required" },
  woocommerce_rest_invalid_shipping_option: { code: "validation", key: "shipping_invalid" },
  woocommerce_rest_shipping_disabled: { code: "shipping", key: "shipping_unavailable" },
  woocommerce_rest_authentication_error: { code: "auth", key: "auth" },
  rest_no_route: { code: "server", key: "network" },
  invalid_phone: { code: "validation", key: "phone_invalid" },
  invalid_postcode: { code: "validation", key: "postal_invalid" },
  insufficient_stock: { code: "business_rule", key: "insufficient_stock" },
  order_exists: { code: "conflict", key: "order_exists" },
};

function messageFor(code: ErrorCode): string {
  return MESSAGES[code] ?? MESSAGES.server ?? "این عملیات انجام نشد. لطفاً دوباره تلاش کنید.";
}

function firstField(fields?: ErrorDetails): string | undefined {
  if (!fields) return undefined;
  return Object.values(fields).find((value): value is string => Boolean(value));
}

/**
 * Convert any thrown value into a user-safe Persian message. Never returns
 * stack traces, SQL errors, internal URLs or raw backend English messages when
 * a known code is available.
 */
export function toUserMessage(error: unknown, fallback?: string): string {
  if (error instanceof AppError) {
    return firstField(error.fields) ?? error.message ?? fallback ?? messageFor(error.code);
  }

  // Error instances (TypeError, AbortError, WcApiError, StoreApiError, ...)
  // carry their own name/message; handle them before the plain-object branch.
  if (error instanceof Error) {
    // Domain errors raised by our own services carry deliberate, user-safe
    // Persian messages; preserve them instead of replacing with a fallback.
    if (error.name === "ShippingConfigError") {
      return error.message || fallback || MESSAGES.server;
    }
    const backendCode = typeof (error as { code?: unknown }).code === "string"
      ? String((error as { code?: unknown }).code)
      : undefined;
    if (backendCode && BACKEND_CODE_MAP[backendCode]) {
      return MESSAGES[BACKEND_CODE_MAP[backendCode].key];
    }

    const name = error.name.toLowerCase();
    const text = error.message.toLowerCase();
    if (name === "aborterror" || text.includes("timeout") || text.includes("timed out")) return MESSAGES.timeout;
    if (name === "typeerror" && (text.includes("fetch") || text.includes("network"))) return MESSAGES.network;
    const mapped = mapKnownText(error.message);
    if (mapped) return mapped;
    if (fallback) return fallback;
    return MESSAGES.server;
  }

  if (error && typeof error === "object") {
    const record = error as Record<string, unknown>;
    const backendCode = typeof record.code === "string" ? record.code : undefined;
    if (backendCode && BACKEND_CODE_MAP[backendCode]) {
      return MESSAGES[BACKEND_CODE_MAP[backendCode].key];
    }

    // Validation helpers return { ok:false, errors }.
    if (record.errors && typeof record.errors === "object") {
      const first = firstField(record.errors as ErrorDetails);
      if (first) return first;
    }

    if (typeof record.message === "string") {
      const mapped = mapKnownText(record.message);
      if (mapped) return mapped;
      // Avoid leaking raw backend text to users.
      return fallback ?? MESSAGES.server;
    }
  }

  return fallback ?? MESSAGES.server;
}

function mapKnownText(text: string): string | undefined {
  const value = text.toLowerCase();
  if (value.includes("out of stock") || value.includes("not in stock")) return MESSAGES.out_of_stock;
  if (value.includes("insufficient stock")) return MESSAGES.insufficient_stock;
  if (value.includes("invalid shipping") || value.includes("shipping option")) return MESSAGES.shipping_invalid;
  if (value.includes("shipping method") && value.includes("not found")) return MESSAGES.shipping_unavailable;
  if (value.includes("postcode") || value.includes("postal code")) return MESSAGES.postal_invalid;
  if (value.includes("phone") && value.includes("valid")) return MESSAGES.phone_invalid;
  if (value.includes("address") && value.includes("required")) return MESSAGES.address_required;
  if (value.includes("payment") && value.includes("failed")) return MESSAGES.payment_failed;
  if (value.includes("order") && value.includes("already")) return MESSAGES.order_exists;
  return undefined;
}

export function errorStatus(error: unknown): number {
  if (error instanceof AppError) return error.status;
  if (error && typeof error === "object" && "status" in error) {
    const status = Number((error as { status?: number }).status);
    if (Number.isFinite(status) && status >= 400 && status <= 599) return status;
  }
  return 502;
}

export function errorCode(error: unknown): ErrorCode {
  if (error instanceof AppError) return error.code;
  if (error && typeof error === "object" && "code" in error) {
    const backend = String((error as { code?: unknown }).code ?? "");
    if (BACKEND_CODE_MAP[backend]) return BACKEND_CODE_MAP[backend].code;
  }
  return "server";
}

export function errorFields(error: unknown): ErrorDetails | undefined {
  return error instanceof AppError ? error.fields : undefined;
}