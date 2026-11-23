/**
 * ONYX order lifecycle — shared by the storefront, the payment page, the
 * customer API and the admin panel.
 *
 * Payment and fulfilment are deliberately separate:
 * - payment status: awaiting_payment → receipt_submitted → approved | rejected
 * - fulfilment status: awaiting_payment → preparing → ready_to_ship → shipped → delivered
 *
 * WooCommerce's own order status is kept aligned for compatibility, but the
 * ONYX meta state is authoritative for the customer journey. Uploading a
 * receipt never marks an order paid.
 */

export type OrderPaymentStatus =
  | "awaiting_payment"
  | "receipt_submitted"
  | "approved"
  | "rejected"
  | "cancelled";

export type OrderFulfillmentStatus =
  | "awaiting_payment"
  | "preparing"
  | "ready_to_ship"
  | "shipped"
  | "delivered"
  | "cancelled";

export type OrderStage =
  | "awaiting_payment"
  | "payment_review"
  | "payment_rejected"
  | "preparing"
  | "ready_to_ship"
  | "shipped"
  | "delivered"
  | "cancelled";

export type OrderState = {
  wooStatus?: string | null;
  paymentStatus?: string | null;
  fulfillmentStatus?: string | null;
};

export const paymentStatusLabels: Record<OrderPaymentStatus, string> = {
  awaiting_payment: "در انتظار پرداخت",
  receipt_submitted: "رسید ارسال شده — در انتظار تأیید",
  approved: "پرداخت تأیید شده",
  rejected: "پرداخت رد شده",
  cancelled: "پرداخت لغو شده",
};

export const fulfillmentStatusLabels: Record<OrderFulfillmentStatus, string> = {
  awaiting_payment: "در انتظار پرداخت",
  preparing: "در حال آماده‌سازی",
  ready_to_ship: "آمادهٔ ارسال",
  shipped: "ارسال شده",
  delivered: "تحویل شده",
  cancelled: "لغو شده",
};

export const stageLabels: Record<OrderStage, string> = {
  awaiting_payment: "در انتظار پرداخت",
  payment_review: "در انتظار تأیید پرداخت",
  payment_rejected: "پرداخت رد شده",
  preparing: "در حال آماده‌سازی",
  ready_to_ship: "آمادهٔ ارسال",
  shipped: "ارسال شده",
  delivered: "تحویل شده",
  cancelled: "لغو شده",
};

export const stageTransitions: Record<OrderStage, OrderStage[]> = {
  awaiting_payment: ["cancelled"],
  payment_review: ["cancelled"],
  payment_rejected: ["cancelled"],
  preparing: ["ready_to_ship", "shipped", "cancelled"],
  ready_to_ship: ["shipped", "cancelled"],
  shipped: ["delivered"],
  delivered: [],
  cancelled: [],
};

function asPaymentStatus(value: string | null | undefined): OrderPaymentStatus | null {
  if (!value) return null;
  return value in paymentStatusLabels ? (value as OrderPaymentStatus) : null;
}

function asFulfillmentStatus(value: string | null | undefined): OrderFulfillmentStatus | null {
  if (!value) return null;
  return value in fulfillmentStatusLabels ? (value as OrderFulfillmentStatus) : null;
}

export function deriveOrderStage(state: OrderState): OrderStage {
  const payment = asPaymentStatus(state.paymentStatus);
  const fulfillment = asFulfillmentStatus(state.fulfillmentStatus);
  const woo = state.wooStatus ?? "";

  if (payment === "cancelled" || fulfillment === "cancelled" || woo === "cancelled" || woo === "refunded") {
    return "cancelled";
  }
  if (fulfillment === "delivered" || woo === "completed") return "delivered";
  if (fulfillment === "shipped") return "shipped";
  if (fulfillment === "ready_to_ship") return "ready_to_ship";
  if (payment === "rejected") return "payment_rejected";
  if (fulfillment === "preparing" || payment === "approved" || woo === "processing") return "preparing";
  if (payment === "receipt_submitted" || woo === "on-hold") return "payment_review";
  return "awaiting_payment";
}

export function canTransition(from: OrderStage, to: OrderStage): boolean {
  return stageTransitions[from]?.includes(to) ?? false;
}

export function allowedStageTransitions(stage: OrderStage): OrderStage[] {
  return stageTransitions[stage] ?? [];
}

export function nextPaymentStatusForApproval(): OrderPaymentStatus {
  return "approved";
}

export function nextFulfillmentForStage(stage: OrderStage): OrderFulfillmentStatus | null {
  switch (stage) {
    case "preparing":
      return "preparing";
    case "ready_to_ship":
      return "ready_to_ship";
    case "shipped":
      return "shipped";
    case "delivered":
      return "delivered";
    case "cancelled":
      return "cancelled";
    default:
      return null;
  }
}

export function nextWooStatusForStage(stage: OrderStage): string | null {
  switch (stage) {
    case "preparing":
    case "ready_to_ship":
    case "shipped":
      return "processing";
    case "delivered":
      return "completed";
    case "cancelled":
      return "cancelled";
    default:
      return null;
  }
}

/** Persian customer-facing message for the persisted stage. */
export function stageMessage(
  stage: OrderStage,
  tracking?: {
    carrier?: string | null;
    code?: string | null;
    carrier_name?: string | null;
    tracking_number?: string | null;
  } | null,
): string {
  const carrier = tracking?.carrier ?? tracking?.carrier_name ?? null;
  const code = tracking?.code ?? tracking?.tracking_number ?? null;
  switch (stage) {
    case "awaiting_payment":
      return "سفارش شما ثبت شد و در انتظار پرداخت است. پس از انتقال کارت‌به‌کارت، رسید پرداخت را در همین صفحه بارگذاری کنید.";
    case "payment_review":
      return "رسید پرداخت شما دریافت شد و سفارش در انتظار تأیید مدیریت است.";
    case "payment_rejected":
      return "رسید پرداخت شما تأیید نشد. لطفاً رسید صحیح یا تصویر واضح‌تری بارگذاری کنید.";
    case "preparing":
      return "پرداخت شما تأیید شد. سفارش شما وارد مرحله آماده‌سازی شده است.";
    case "ready_to_ship":
      return "سفارش شما آمادهٔ ارسال است و به‌زودی تحویل شرکت حمل‌ونقل می‌شود.";
    case "shipped": {
      const parts = ["سفارش شما ارسال شد."];
      if (carrier) parts.push(`شرکت حمل: ${carrier}.`);
      if (code) parts.push(`کد رهگیری: ${code}.`);
      return parts.join(" ");
    }
    case "delivered":
      return "سفارش شما تحویل داده شد.";
    case "cancelled":
      return "این سفارش لغو شده است. در صورت پرداخت، برای پیگیری بازپرداخت با پشتیبانی تماس بگیرید.";
  }
}

export function isPaymentReceiptAllowed(stage: OrderStage): boolean {
  return stage === "awaiting_payment" || stage === "payment_rejected";
}

export function isPaymentReviewable(stage: OrderStage): boolean {
  return stage === "payment_review";
}
