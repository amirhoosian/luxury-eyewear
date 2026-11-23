/**
 * برچسب‌ها و قالب‌بندهای مشترک پنل مدیریت (توابع خالص؛ بدون دسترسی شبکه).
 * مقادیر وضعیت دقیقاً از قرارداد بک‌اند (bootstrap-commerce / اکستنشن) می‌آیند.
 */

export const orderStatusLabels: Record<string, string> = {
  // Directus / custom commerce statuses
  pending_payment: "در انتظار پرداخت",
  payment_review: "در بررسی پرداخت",
  paid: "پرداخت شده",
  processing: "در حال آماده‌سازی",
  shipped: "ارسال شده",
  delivered: "تحویل شده",
  cancelled: "لغو شده",
  refunded: "بازپرداخت شده",
  // WooCommerce core statuses
  pending: "در انتظار پرداخت",
  "on-hold": "در انتظار بررسی",
  completed: "تکمیل شده",
  failed: "ناموفق",
};

export const paymentStatusLabels: Record<string, string> = {
  awaiting_payment: "در انتظار پرداخت",
  initiated: "آغاز شده",
  awaiting_review: "در انتظار بررسی",
  receipt_submitted: "در انتظار بررسی",
  approved: "تأیید شده",
  rejected: "رد شده",
  failed: "ناموفق",
  cancelled: "لغو شده",
};

/** گذارهای مجاز وضعیت سفارش — مطابق جدول enforced transitions اکستنشن. */
export const allowedOrderTransitions: Record<string, string[]> = {
  pending_payment: ["cancelled"],
  payment_review: ["cancelled"],
  paid: ["processing"],
  processing: ["shipped"],
  shipped: ["delivered"],
  delivered: [],
  cancelled: [],
  refunded: [],
  // WooCommerce core statuses (headless orders created as `pending`).
  pending: ["processing", "on-hold", "completed", "cancelled"],
  "on-hold": ["processing", "completed", "cancelled"],
  completed: ["refunded"],
  failed: ["pending", "processing", "cancelled"],
};

export const orderTransitionLabels: Record<string, string> = {
  cancelled: "لغو سفارش",
  processing: "شروع آماده‌سازی",
  shipped: "ثبت ارسال",
  delivered: "تحویل داده شد",
  pending: "در انتظار پرداخت",
  "on-hold": "در انتظار بررسی",
  completed: "تکمیل سفارش",
  refunded: "بازپرداخت",
  failed: "ناموفق",
};

export const productStatusLabels: Record<string, string> = {
  published: "منتشر شده",
  draft: "پیش‌نویس",
  archived: "بایگانی",
  // WooCommerce
  publish: "منتشر شده",
  private: "خصوصی",
  pending: "در انتظار",
};

export const availabilityLabels: Record<string, string> = {
  in_stock: "موجود",
  out_of_stock: "ناموجود",
  preorder: "پیش‌خرید",
};

export const reviewStatusLabels: Record<string, string> = {
  pending: "در انتظار بررسی",
  published: "تأیید شده",
  rejected: "رد شده",
};

export const discountTypeLabels: Record<string, string> = {
  percentage: "درصدی",
  fixed: "مبلغ ثابت",
};

export const customerStatusLabels: Record<string, string> = {
  active: "فعال",
  suspended: "معلق",
  closed: "بسته شده",
};

export const userStatusLabels: Record<string, string> = {
  active: "فعال",
  suspended: "غیرفعال",
};

export function formatToman(value: string | number | null | undefined): string {
  const numeric = typeof value === "string" ? Number(value) : value;
  if (numeric === null || numeric === undefined || !Number.isFinite(numeric)) return "—";
  return `${new Intl.NumberFormat("fa-IR").format(numeric)} تومان`;
}

export function formatDateFa(value: string | null | undefined): string {
  if (!value) return "—";
  try {
    return new Intl.DateTimeFormat("fa-IR", { dateStyle: "medium" }).format(new Date(value));
  } catch {
    return value;
  }
}

export function formatDateFaFull(value: string | null | undefined): string {
  if (!value) return "—";
  try {
    return new Intl.DateTimeFormat("fa-IR", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
  } catch {
    return value;
  }
}

export function toFaDigits(value: number | string): string {
  return String(value).replace(/[0-9]/g, (digit) => "۰۱۲۳۴۵۶۷۸۹"[Number(digit)]);
}

/** مقدار تخفیف را برای نمایش بازمی‌گرداند: درصد یا مبلغ ثابت. */
export function formatDiscountValue(type: string, value: string | number | null | undefined): string {
  const numeric = typeof value === "string" ? Number(value) : value;
  if (numeric === null || numeric === undefined || !Number.isFinite(numeric)) return "—";
  if (type === "percentage") return `${toFaDigits(String(numeric))}٪`;
  return formatToman(numeric);
}
