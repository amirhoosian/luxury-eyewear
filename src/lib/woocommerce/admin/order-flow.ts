import "server-only";

import { wcRequest } from "@/lib/woocommerce/client";
import { AppError } from "@/lib/errors/messages";
import {
  allowedStageTransitions,
  canTransition,
  deriveOrderStage,
  type OrderStage,
} from "@/lib/orders/lifecycle";
import type { AdminActor } from "./service";
import type { AdminPaymentQueueItem } from "@/types/admin";
import type { WooOrder } from "./mappers";

/**
 * WooCommerce-backed ONYX order lifecycle.
 *
 * WooCommerce order status is kept aligned for compatibility, but payment and
 * fulfilment are stored separately in order meta:
 *   onyx_payment_status, onyx_fulfillment_status, onyx_payments,
 *   onyx_shipments, onyx_status_history
 *
 * Every write appends an audit history entry (actor + timestamp) and a private
 * WooCommerce order note. Only this module may move an order forward.
 */

type PaymentRecord = {
  id: number;
  status: string;
  amount: string;
  currency: string;
  reference_number: string | null;
  submitted_at: string | null;
  reviewed_at: string | null;
  reviewed_by: string | null;
  rejection_reason: string | null;
  receipt_file?: string;
  receipt_name?: string;
  receipt_mime?: string;
};

type ShipmentRecord = {
  id: number;
  carrier_name: string;
  tracking_number: string;
  status: string;
  shipped_at: string | null;
  delivered_at: string | null;
};

type HistoryEntry = {
  at: string;
  kind: string;
  from: string | null;
  to: string;
  actor: string;
};

function metaValue(order: WooOrder, key: string): unknown {
  return (order.meta_data ?? []).find((entry) => entry.key === key)?.value;
}

function listMeta<T>(order: WooOrder, key: string): T[] {
  const raw = metaValue(order, key);
  if (raw === null || raw === undefined || raw === "") return [];
  if (Array.isArray(raw)) return raw as T[];
  if (typeof raw === "string") {
    try {
      const parsed = JSON.parse(raw) as unknown;
      return Array.isArray(parsed) ? (parsed as T[]) : [];
    } catch {
      return [];
    }
  }
  return [];
}

export function readOrderState(order: WooOrder): {
  paymentStatus: string;
  fulfillmentStatus: string;
  stage: OrderStage;
  payments: PaymentRecord[];
  shipments: ShipmentRecord[];
  history: HistoryEntry[];
} {
  const paymentStatus = String(metaValue(order, "onyx_payment_status") ?? "awaiting_payment");
  const fulfillmentStatus = String(metaValue(order, "onyx_fulfillment_status") ?? "awaiting_payment");
  return {
    paymentStatus,
    fulfillmentStatus,
    stage: deriveOrderStage({ wooStatus: order.status, paymentStatus, fulfillmentStatus }),
    payments: listMeta<PaymentRecord>(order, "onyx_payments"),
    shipments: listMeta<ShipmentRecord>(order, "onyx_shipments"),
    history: listMeta<HistoryEntry>(order, "onyx_status_history"),
  };
}

async function fetchOrder(orderId: string): Promise<WooOrder> {
  const id = Number(orderId);
  if (!Number.isSafeInteger(id) || id <= 0) throw new AppError("سفارش پیدا نشد.", { status: 404, code: "not_found" });
  const order = await wcRequest<WooOrder>(`/orders/${id}`, { revalidate: 0 });
  if (!order?.id) throw new AppError("سفارش پیدا نشد.", { status: 404, code: "not_found" });
  return order;
}

function historyEntry(
  actor: AdminActor,
  kind: string,
  from: string | null,
  to: string,
): HistoryEntry {
  return { at: new Date().toISOString(), kind, from, to, actor: actor.email };
}

async function writeFlow(
  actor: AdminActor,
  order: WooOrder,
  patch: {
    wooStatus?: string;
    paymentStatus?: string;
    fulfillmentStatus?: string;
    payments?: PaymentRecord[];
    shipments?: ShipmentRecord[];
    history: HistoryEntry[];
  },
  note?: string,
): Promise<WooOrder> {
  const meta: { key: string; value: string }[] = [
    { key: "onyx_status_history", value: JSON.stringify(patch.history) },
  ];
  if (patch.paymentStatus) meta.push({ key: "onyx_payment_status", value: patch.paymentStatus });
  if (patch.fulfillmentStatus) meta.push({ key: "onyx_fulfillment_status", value: patch.fulfillmentStatus });
  if (patch.payments) meta.push({ key: "onyx_payments", value: JSON.stringify(patch.payments) });
  if (patch.shipments) meta.push({ key: "onyx_shipments", value: JSON.stringify(patch.shipments) });

  await wcRequest(`/orders/${order.id}`, {
    method: "PUT",
    body: {
      ...(patch.wooStatus ? { status: patch.wooStatus } : {}),
      meta_data: meta,
    },
  });

  if (note) {
    await wcRequest(`/orders/${order.id}/notes`, {
      method: "POST",
      body: { note: `${note} (${actor.email})`, customer_note: false },
    }).catch(() => undefined);
  }

  return fetchOrder(String(order.id));
}

export async function listWooPaymentQueue(_actor: AdminActor): Promise<AdminPaymentQueueItem[]> {
  const orders = await wcRequest<WooOrder[]>("/orders", {
    query: { per_page: 100, status: "on-hold", orderby: "date", order: "desc" },
  });
  const rows = Array.isArray(orders) ? orders : [];
  return rows
    .map((order) => {
      const state = readOrderState(order);
      if (state.paymentStatus !== "receipt_submitted") return null;
      const latest = [...state.payments].reverse().find((payment) => payment.status === "awaiting_review");
      if (!latest) return null;
      return {
        // In WooCommerce mode the review unit is the order; this id is passed
        // back to the review route unchanged.
        id: order.id,
        order_id: order.id,
        amount: latest.amount || order.total || "0",
        currency: latest.currency || order.currency || "IRT",
        reference_number: latest.reference_number ?? null,
        submitted_at: latest.submitted_at ?? null,
        order_number: order.number ? `#${order.number}` : `#${order.id}`,
        total: order.total ?? "0",
      } satisfies AdminPaymentQueueItem;
    })
    .filter((row): row is AdminPaymentQueueItem => Boolean(row));
}

export async function reviewWooPayment(
  actor: AdminActor,
  orderId: string,
  decision: "approve" | "reject",
  rejectionReason?: string,
): Promise<WooOrder> {
  const order = await fetchOrder(orderId);
  const state = readOrderState(order);
  if (state.paymentStatus !== "receipt_submitted") {
    throw new AppError("این سفارش در وضعیت «در انتظار تأیید پرداخت» نیست.", { status: 409, code: "conflict" });
  }

  const payments = [...state.payments];
  const index = (() => {
    for (let cursor = payments.length - 1; cursor >= 0; cursor -= 1) {
      if (payments[cursor].status === "awaiting_review") return cursor;
    }
    return payments.length - 1;
  })();
  if (index < 0) {
    throw new AppError("رسید پرداختی برای بررسی وجود ندارد.", { status: 409, code: "conflict" });
  }

  const reviewedAt = new Date().toISOString();
  const approved = decision === "approve";
  payments[index] = {
    ...payments[index],
    status: approved ? "approved" : "rejected",
    reviewed_at: reviewedAt,
    reviewed_by: actor.email,
    rejection_reason: approved ? null : (rejectionReason ?? "").trim() || "رسید پرداخت تأیید نشد.",
  };

  const history = [
    ...state.history,
    historyEntry(actor, "payment", "receipt_submitted", approved ? "approved" : "rejected"),
  ];

  return writeFlow(
    actor,
    order,
    {
      wooStatus: approved ? "processing" : "pending",
      paymentStatus: approved ? "approved" : "rejected",
      fulfillmentStatus: approved ? "preparing" : "awaiting_payment",
      payments,
      history,
    },
    approved
      ? "پرداخت کارت‌به‌کارت تأیید شد و سفارش وارد آماده‌سازی شد."
      : `پرداخت رد شد: ${payments[index].rejection_reason}`,
  );
}

export async function createWooShipment(
  actor: AdminActor,
  orderId: string,
  input: { carrier_name: string; tracking_number: string },
): Promise<WooOrder> {
  const order = await fetchOrder(orderId);
  const state = readOrderState(order);
  if (state.paymentStatus !== "approved") {
    throw new AppError("پیش از ثبت ارسال باید پرداخت تأیید شده باشد.", { status: 409, code: "conflict" });
  }
  if (state.stage === "cancelled" || state.stage === "delivered") {
    throw new AppError("برای سفارش لغوشده یا تحویل‌شده امکان ثبت مرسوله وجود ندارد.", {
      status: 409,
      code: "conflict",
    });
  }

  const carrier = input.carrier_name.trim();
  const tracking = input.tracking_number.trim();
  if (!carrier || !tracking) {
    throw new AppError("نام شرکت حمل و شمارهٔ رهگیری الزامی است.", { status: 400, code: "validation" });
  }

  const now = new Date().toISOString();
  const shipments = [...state.shipments];
  const existingIndex = shipments.length - 1;
  const updating = state.fulfillmentStatus === "shipped" && existingIndex >= 0;

  if (updating) {
    shipments[existingIndex] = {
      ...shipments[existingIndex],
      carrier_name: carrier,
      tracking_number: tracking,
      status: "shipped",
      shipped_at: shipments[existingIndex].shipped_at ?? now,
    };
  } else {
    const nextId = shipments.reduce((max, shipment) => Math.max(max, Number(shipment.id) || 0), 0) + 1;
    shipments.push({
      id: nextId,
      carrier_name: carrier,
      tracking_number: tracking,
      status: "shipped",
      shipped_at: now,
      delivered_at: null,
    });
  }

  const history = [
    ...state.history,
    historyEntry(actor, updating ? "tracking_updated" : "shipment", state.stage, "shipped"),
  ];

  return writeFlow(
    actor,
    order,
    {
      wooStatus: "processing",
      fulfillmentStatus: "shipped",
      shipments,
      history,
    },
    updating
      ? `اطلاعات رهگیری به‌روزرسانی شد: ${carrier} — ${tracking}`
      : `سفارش ارسال شد: ${carrier} — ${tracking}`,
  );
}

export async function transitionWooOrder(
  actor: AdminActor,
  orderId: string,
  target: OrderStage,
): Promise<WooOrder> {
  const order = await fetchOrder(orderId);
  const state = readOrderState(order);

  if (!allowedStageTransitions(state.stage).includes(target) || !canTransition(state.stage, target)) {
    throw new AppError("گذار از وضعیت فعلی به وضعیت درخواستی مجاز نیست.", { status: 409, code: "conflict" });
  }

  if (target === "shipped" && state.shipments.length === 0) {
    throw new AppError("ابتدا شرکت حمل و شمارهٔ رهگیری را ثبت کنید.", { status: 409, code: "conflict" });
  }

  const history = [...state.history, historyEntry(actor, "fulfillment", state.stage, target)];
  const now = new Date().toISOString();
  const shipments = state.shipments.map((shipment) =>
    target === "delivered" && !shipment.delivered_at
      ? { ...shipment, status: "delivered", delivered_at: now }
      : shipment,
  );

  const patch: Parameters<typeof writeFlow>[2] = { history, shipments };
  if (target === "preparing") {
    patch.fulfillmentStatus = "preparing";
    patch.wooStatus = "processing";
  } else if (target === "ready_to_ship") {
    patch.fulfillmentStatus = "ready_to_ship";
    patch.wooStatus = "processing";
  } else if (target === "shipped") {
    patch.fulfillmentStatus = "shipped";
    patch.wooStatus = "processing";
  } else if (target === "delivered") {
    patch.fulfillmentStatus = "delivered";
    patch.wooStatus = "completed";
  } else if (target === "cancelled") {
    patch.fulfillmentStatus = "cancelled";
    patch.wooStatus = "cancelled";
    if (state.paymentStatus !== "approved") patch.paymentStatus = "cancelled";
  }

  const labels: Record<string, string> = {
    preparing: "آماده‌سازی سفارش آغاز شد.",
    ready_to_ship: "سفارش آمادهٔ ارسال شد.",
    shipped: "سفارش ارسال شد.",
    delivered: "سفارش تحویل داده شد.",
    cancelled: "سفارش لغو شد.",
  };

  return writeFlow(actor, order, patch, labels[target] ?? "وضعیت سفارش به‌روزرسانی شد.");
}
