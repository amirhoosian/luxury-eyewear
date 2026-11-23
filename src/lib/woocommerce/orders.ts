import "server-only";

import { wcRequest } from "@/lib/woocommerce/client";
import type { ShippingAddress } from "@/lib/shipping/types";

export type WooOrderLineInput = {
  product_id: number;
  variation_id?: number | null;
  quantity: number;
};

export type WooOrderInput = {
  customerId: string;
  email: string;
  /** Address resolved from the customer's own address book. */
  address: ShippingAddress;
  /** Stable id of the saved address, stored permanently on the order. */
  addressId?: number | null;
  items: WooOrderLineInput[];
  shipping: { method_id: string; method_title: string; total: string } | null;
  discountCode?: string | null;
  customerNote?: string | null;
  clientOrderId?: string | null;
  shippingRequiresConfirmation?: boolean;
  location?: { latitude: number | null; longitude: number | null; source: string | null };
};

export type WooOrderResult = {
  id: number;
  number: string;
  total: string;
  status: string;
};

type WooOrderLookup = WooOrderResult & {
  meta_data?: { key: string; value: unknown }[];
};

function metaValue(order: { meta_data?: { key: string; value: unknown }[] }, key: string): unknown {
  return order.meta_data?.find((entry) => entry.key === key)?.value;
}

/** Idempotency guard for double-submitted checkouts. */
export async function findWooOrderByClientId(
  customerId: string,
  clientOrderId: string,
): Promise<WooOrderResult | null> {
  if (!clientOrderId) return null;
  const numericId = Number(customerId);
  if (!Number.isSafeInteger(numericId) || numericId <= 0) return null;
  const orders = await wcRequest<WooOrderLookup[]>("/orders", {
    query: { customer: numericId, per_page: 100, orderby: "date", order: "desc" },
  });
  const match = (Array.isArray(orders) ? orders : []).find(
    (order) => metaValue(order, "onyx_client_order_id") === clientOrderId,
  );
  return match
    ? { id: match.id, number: match.number, total: match.total, status: match.status }
    : null;
}

function addressPayload(address: ShippingAddress, email?: string) {
  const [firstName, ...rest] = address.recipient_name.trim().split(/\s+/);
  const shared = {
    first_name: firstName ?? "",
    last_name: rest.join(" "),
    address_1: address.address_line1,
    address_2: address.address_line2 ?? "",
    city: address.city ?? "",
    state: address.province ?? "",
    postcode: address.postal_code ?? "",
    country: address.country ?? "IR",
    phone: address.phone,
  };
  return email ? { ...shared, email } : shared;
}

/**
 * Create a WooCommerce order in `pending` status with the manual bank-transfer
 * gateway. `set_paid` is always false: payment is confirmed by a human in the
 * admin payment-review flow, never by the storefront.
 */
export async function createWooOrder(input: WooOrderInput): Promise<WooOrderResult> {
  const address = addressPayload(input.address, input.email);
  const noteParts = [input.customerNote, input.shippingRequiresConfirmation ? "هزینهٔ ارسال پس از هماهنگی نهایی می‌شود." : ""]
    .filter(Boolean)
    .join(" — ");

  const metaData: { key: string; value: string }[] = [];
  if (input.clientOrderId) metaData.push({ key: "onyx_client_order_id", value: input.clientOrderId });
  if (input.location) {
    metaData.push({ key: "onyx_location", value: JSON.stringify(input.location) });
  }
  if (input.addressId) {
    metaData.push({ key: "onyx_address_id", value: String(input.addressId) });
  }
  // Permanent snapshot: later address-book edits must not change this order.
  metaData.push({ key: "onyx_shipping_address", value: JSON.stringify(input.address) });
  metaData.push({ key: "onyx_payment_status", value: "awaiting_payment" });
  metaData.push({ key: "onyx_fulfillment_status", value: "awaiting_payment" });
  metaData.push({
    key: "onyx_status_history",
    value: JSON.stringify([
      {
        at: new Date().toISOString(),
        kind: "order",
        from: null,
        to: "awaiting_payment",
        actor: "customer",
        actor_id: String(input.customerId),
      },
    ]),
  });
  if (input.shipping) {
    metaData.push({
      key: "onyx_shipping_quote",
      value: JSON.stringify({
        method_id: input.shipping.method_id,
        total: input.shipping.total,
        requires_confirmation: Boolean(input.shippingRequiresConfirmation),
      }),
    });
  }

  const body = {
    customer_id: Number(input.customerId) || 0,
    status: "pending",
    set_paid: false,
    payment_method: "bacs",
    payment_method_title: "انتقال بانکی (کارت به کارت)",
    billing: address,
    shipping: address,
    line_items: input.items.map((item) => ({
      product_id: Number(item.product_id),
      variation_id: item.variation_id ?? undefined,
      quantity: item.quantity,
    })),
    ...(input.shipping
      ? {
          shipping_lines: [
            {
              method_id: input.shipping.method_id,
              method_title: input.shipping.method_title,
              total: input.shipping.total,
            },
          ],
        }
      : {}),
    ...(input.discountCode ? { coupon_lines: [{ code: input.discountCode }] } : {}),
    customer_note: noteParts,
    meta_data: metaData,
  };

  return wcRequest<WooOrderResult>("/orders", { method: "POST", body });
}