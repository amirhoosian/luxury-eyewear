import "server-only";

import { wcRequest, WcApiError } from "@/lib/woocommerce/client";
import type { WooOrder } from "@/lib/woocommerce/admin/mappers";
import {
  deriveOrderStage,
  isPaymentReceiptAllowed,
  stageMessage,
  type OrderFulfillmentStatus,
  type OrderPaymentStatus,
  type OrderStage,
} from "@/lib/orders/lifecycle";

/**
 * Customer-facing order read model for WooCommerce.
 *
 * Orders are fetched with the server-side consumer key (the browser never sees
 * it), then filtered by `customer_id`. Every detail read re-checks ownership;
 * an order id alone never grants access.
 */

export type CustomerPayment = {
  id: number;
  status: string;
  amount: string;
  currency: string;
  reference_number: string | null;
  submitted_at: string | null;
  reviewed_at: string | null;
  rejection_reason: string | null;
  receipt: { available: boolean; name: string | null; mime: string | null } | null;
  receipt_url: string | null;
};

export type CustomerShipment = {
  id: number;
  carrier_name: string;
  tracking_number: string;
  status: string;
  shipped_at: string | null;
  delivered_at: string | null;
};

export type CustomerHistoryEntry = {
  at: string;
  kind: string;
  from: string | null;
  to: string;
  actor: string;
};

export type CustomerOrder = {
  id: number;
  order_number: string;
  status: string;
  stage: OrderStage;
  payment_status: OrderPaymentStatus;
  fulfillment_status: OrderFulfillmentStatus;
  status_message: string;
  total: string;
  subtotal: string;
  discount_total: string;
  shipping_total: string;
  currency: string;
  date_created: string;
  paid_at: string | null;
  item_count: number;
  items: {
    id: number;
    product_name_fa: string;
    sku: string;
    quantity: number;
    unit_price: string;
    line_total: string;
  }[];
  shipping_address: {
    recipient_name: string;
    phone: string;
    country: string;
    province: string | null;
    city: string;
    address_line1: string;
    address_line2: string | null;
    postal_code: string;
    instructions: string | null;
  } | null;
  payments: CustomerPayment[];
  shipments: CustomerShipment[];
  history: CustomerHistoryEntry[];
  tracking: { carrier_name: string; tracking_number: string; shipped_at: string | null } | null;
  payment_url: string | null;
  can_submit_receipt: boolean;
};

type ReceiptMeta = {
  receipt_file?: string;
  receipt_name?: string;
  receipt_mime?: string;
};

type PaymentMeta = {
  id?: number;
  status?: string;
  amount?: string;
  currency?: string;
  reference_number?: string | null;
  submitted_at?: string | null;
  reviewed_at?: string | null;
  reviewed_by?: string | null;
  rejection_reason?: string | null;
} & ReceiptMeta;

type ShipmentMeta = {
  id?: number;
  carrier_name?: string;
  tracking_number?: string;
  status?: string;
  shipped_at?: string | null;
  delivered_at?: string | null;
};

function metaValue(order: WooOrder, key: string): unknown {
  return (order.meta_data ?? []).find((entry) => entry.key === key)?.value;
}

export function parseJsonMeta<T>(order: WooOrder, key: string, fallback: T): T {
  const raw = metaValue(order, key);
  if (raw === null || raw === undefined || raw === "") return fallback;
  if (typeof raw === "string") {
    try {
      return JSON.parse(raw) as T;
    } catch {
      return fallback;
    }
  }
  return raw as T;
}

export function readPaymentStatus(order: WooOrder): OrderPaymentStatus {
  const value = String(metaValue(order, "onyx_payment_status") ?? "");
  return (["awaiting_payment", "receipt_submitted", "approved", "rejected", "cancelled"] as const).includes(
    value as OrderPaymentStatus,
  )
    ? (value as OrderPaymentStatus)
    : "awaiting_payment";
}

export function readFulfillmentStatus(order: WooOrder): OrderFulfillmentStatus {
  const value = String(metaValue(order, "onyx_fulfillment_status") ?? "");
  return (
    ["awaiting_payment", "preparing", "ready_to_ship", "shipped", "delivered", "cancelled"] as const
  ).includes(value as OrderFulfillmentStatus)
    ? (value as OrderFulfillmentStatus)
    : "awaiting_payment";
}

export function readPayments(order: WooOrder): PaymentMeta[] {
  const rows = parseJsonMeta<PaymentMeta[]>(order, "onyx_payments", []);
  return Array.isArray(rows) ? rows : [];
}

export function readShipments(order: WooOrder): ShipmentMeta[] {
  const rows = parseJsonMeta<ShipmentMeta[]>(order, "onyx_shipments", []);
  return Array.isArray(rows) ? rows : [];
}

export function readHistory(order: WooOrder): CustomerHistoryEntry[] {
  const rows = parseJsonMeta<CustomerHistoryEntry[]>(order, "onyx_status_history", []);
  return Array.isArray(rows) ? rows : [];
}

function sanitizePayment(orderId: number, payment: PaymentMeta, index: number): CustomerPayment {
  const hasReceipt = Boolean(payment.receipt_file);
  return {
    id: Number(payment.id) || index + 1,
    status: payment.status ?? "awaiting_review",
    amount: payment.amount ?? "0",
    currency: payment.currency ?? "IRT",
    reference_number: payment.reference_number ?? null,
    submitted_at: payment.submitted_at ?? null,
    reviewed_at: payment.reviewed_at ?? null,
    rejection_reason: payment.rejection_reason ?? null,
    receipt: hasReceipt
      ? { available: true, name: payment.receipt_name ?? null, mime: payment.receipt_mime ?? null }
      : null,
    receipt_url: hasReceipt
      ? `/api/commerce/orders/${orderId}/receipt?payment=${encodeURIComponent(String(Number(payment.id) || index + 1))}`
      : null,
  };
}

function shippingSnapshot(order: WooOrder): CustomerOrder["shipping_address"] {
  const stored = parseJsonMeta<Record<string, unknown> | null>(order, "onyx_shipping_address", null);
  if (stored && typeof stored === "object") {
    const record = stored as Record<string, unknown>;
    const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");
    const address = text(record.address_line1);
    if (address) {
      return {
        recipient_name: text(record.recipient_name),
        phone: text(record.phone),
        country: text(record.country) || "IR",
        province: text(record.province) || null,
        city: text(record.city),
        address_line1: address,
        address_line2: text(record.address_line2) || null,
        postal_code: text(record.postal_code),
        instructions: text(record.instructions) || null,
      };
    }
  }

  const billing = order.billing ?? {};
  const addressLine1 = [billing.address_1, billing.address_2].filter(Boolean).join(" ");
  if (!addressLine1 && !billing.city) return null;
  return {
    recipient_name: [billing.first_name, billing.last_name].filter(Boolean).join(" ").trim(),
    phone: billing.phone ?? "",
    country: billing.country ?? "IR",
    province: billing.state || null,
    city: billing.city ?? "",
    address_line1: addressLine1,
    address_line2: null,
    postal_code: billing.postcode ?? "",
    instructions: order.customer_note ?? null,
  };
}

export function mapCustomerOrder(order: WooOrder): CustomerOrder {
  const paymentStatus = readPaymentStatus(order);
  const fulfillmentStatus = readFulfillmentStatus(order);
  const stage = deriveOrderStage({ wooStatus: order.status, paymentStatus, fulfillmentStatus });
  const shipments = readShipments(order);
  const latestShipment = shipments.length > 0 ? shipments[shipments.length - 1] : null;
  const tracking = latestShipment
    ? {
        carrier_name: latestShipment.carrier_name ?? "",
        tracking_number: latestShipment.tracking_number ?? "",
        shipped_at: latestShipment.shipped_at ?? null,
      }
    : null;
  const items = (order.line_items ?? []).map((item) => ({
    id: item.id,
    product_name_fa: item.name,
    sku: item.sku ?? "",
    quantity: item.quantity,
    unit_price: String(item.price ?? "0"),
    line_total: item.total ?? "0",
  }));

  return {
    id: order.id,
    order_number: order.number ? `#${order.number}` : `#${order.id}`,
    status: stage,
    stage,
    payment_status: paymentStatus,
    fulfillment_status: fulfillmentStatus,
    status_message: stageMessage(stage, tracking),
    total: order.total ?? "0",
    subtotal: order.subtotal ?? "0",
    discount_total: order.discount_total ?? "0",
    shipping_total: order.shipping_total ?? "0",
    currency: order.currency ?? "IRT",
    date_created: order.date_created ?? new Date().toISOString(),
    paid_at: order.date_paid ?? null,
    item_count: items.reduce((total, item) => total + item.quantity, 0),
    items,
    shipping_address: shippingSnapshot(order),
    payments: readPayments(order).map((payment, index) => sanitizePayment(order.id, payment, index)),
    shipments: shipments.map((shipment, index) => ({
      id: Number(shipment.id) || index + 1,
      carrier_name: shipment.carrier_name ?? "",
      tracking_number: shipment.tracking_number ?? "",
      status: shipment.status ?? "shipped",
      shipped_at: shipment.shipped_at ?? null,
      delivered_at: shipment.delivered_at ?? null,
    })),
    history: readHistory(order),
    tracking,
    payment_url: `/account/orders/${order.id}/pay`,
    can_submit_receipt: isPaymentReceiptAllowed(stage),
  };
}

function numericCustomerId(value: string): number {
  const id = Number(value);
  if (!Number.isSafeInteger(id) || id <= 0) throw new WcApiError(401, "برای این عملیات باید وارد حساب شوید.");
  return id;
}

export async function listWooCustomerOrders(customerId: string): Promise<CustomerOrder[]> {
  const id = numericCustomerId(customerId);
  const rows = await wcRequest<WooOrder[]>("/orders", {
    query: { customer: id, per_page: 50, orderby: "date", order: "desc" },
  });
  return (Array.isArray(rows) ? rows : [])
    .filter((order) => Number(order.customer_id) === id)
    .map(mapCustomerOrder);
}

export async function getWooCustomerOrderRaw(customerId: string, orderId: string): Promise<WooOrder> {
  const id = numericCustomerId(customerId);
  const numericOrderId = Number(orderId);
  if (!Number.isSafeInteger(numericOrderId) || numericOrderId <= 0) {
    throw new WcApiError(404, "سفارش پیدا نشد.", "not_found");
  }
  const order = await wcRequest<WooOrder>(`/orders/${numericOrderId}`, { revalidate: 0 });
  if (!order || Number(order.customer_id) !== id) {
    // Do not reveal whether someone else's order exists.
    throw new WcApiError(404, "سفارش پیدا نشد.", "not_found");
  }
  return order;
}

export async function getWooCustomerOrder(customerId: string, orderId: string): Promise<CustomerOrder> {
  return mapCustomerOrder(await getWooCustomerOrderRaw(customerId, orderId));
}
