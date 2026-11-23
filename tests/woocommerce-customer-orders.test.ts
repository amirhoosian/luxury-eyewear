import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

vi.mock("@/lib/woocommerce/client", () => ({
  wcRequest: vi.fn(),
  WcApiError: class WcApiError extends Error {
    readonly status: number;
    readonly code?: string;
    constructor(status: number, message: string, code?: string) {
      super(message);
      this.name = "WcApiError";
      this.status = status;
      this.code = code;
    }
  },
}));

import { wcRequest } from "@/lib/woocommerce/client";
import {
  getWooCustomerOrder,
  listWooCustomerOrders,
  mapCustomerOrder,
} from "@/lib/woocommerce/customer-orders";
import type { WooOrder } from "@/lib/woocommerce/admin/mappers";

const mockWc = vi.mocked(wcRequest);

const order: WooOrder = {
  id: 99,
  number: "ONX-99",
  status: "on-hold",
  currency: "IRT",
  total: "50000",
  subtotal: "45000",
  discount_total: "0",
  shipping_total: "5000",
  customer_id: 7,
  date_created: "2026-11-23T10:00:00",
  billing: { first_name: "علی", last_name: "رضایی", phone: "09121234567" },
  line_items: [{ id: 1, name: "فریم تست", product_id: 22, quantity: 1, sku: "ONX-22", price: "45000", total: "45000" }],
  meta_data: [
    { key: "onyx_payment_status", value: "receipt_submitted" },
    { key: "onyx_fulfillment_status", value: "awaiting_payment" },
    {
      key: "onyx_payments",
      value: JSON.stringify([
        {
          id: 1,
          status: "awaiting_review",
          amount: "50000",
          currency: "IRT",
          reference_number: "REF-1",
          submitted_at: "2026-11-23T11:00:00",
          reviewed_at: null,
          reviewed_by: null,
          rejection_reason: null,
          receipt_file: "private-name.pdf",
          receipt_name: "receipt.pdf",
          receipt_mime: "application/pdf",
        },
      ]),
    },
    {
      key: "onyx_shipments",
      value: JSON.stringify([]),
    },
    {
      key: "onyx_status_history",
      value: JSON.stringify([
        { at: "2026-11-23T10:00:00", kind: "order", from: null, to: "awaiting_payment", actor: "customer:7" },
        { at: "2026-11-23T11:00:00", kind: "payment", from: "awaiting_payment", to: "receipt_submitted", actor: "customer:7" },
      ]),
    },
    {
      key: "onyx_shipping_address",
      value: JSON.stringify({
        recipient_name: "علی رضایی",
        phone: "09121234567",
        country: "IR",
        province: "تهران",
        city: "تهران",
        address_line1: "خیابان ولیعصر، پلاک ۱۰",
        address_line2: null,
        postal_code: "1234567890",
      }),
    },
  ],
};

beforeEach(() => {
  mockWc.mockReset();
});

describe("customer order read model", () => {
  it("maps a receipt-submitted order without leaking the private file name", () => {
    const mapped = mapCustomerOrder(order);
    expect(mapped.stage).toBe("payment_review");
    expect(mapped.payment_status).toBe("receipt_submitted");
    expect(mapped.fulfillment_status).toBe("awaiting_payment");
    expect(mapped.can_submit_receipt).toBe(false);
    expect(mapped.status_message).toContain("در انتظار تأیید مدیریت");
    expect(mapped.payments).toHaveLength(1);
    expect(mapped.payments[0].receipt_url).toBe("/api/commerce/orders/99/receipt?payment=1");
    expect(JSON.stringify(mapped)).not.toContain("private-name.pdf");
    expect(mapped.shipping_address).toMatchObject({ city: "تهران", address_line1: "خیابان ولیعصر، پلاک ۱۰" });
    expect(mapped.history).toHaveLength(2);
  });

  it("shows tracking details on a shipped order", () => {
    const shipped: WooOrder = {
      ...order,
      status: "processing",
      meta_data: [
        ...(order.meta_data ?? []).filter(
          (entry) =>
            entry.key !== "onyx_payment_status" &&
            entry.key !== "onyx_fulfillment_status" &&
            entry.key !== "onyx_shipments",
        ),
        { key: "onyx_payment_status", value: "approved" },
        { key: "onyx_fulfillment_status", value: "shipped" },
        {
          key: "onyx_shipments",
          value: JSON.stringify([
            {
              id: 1,
              carrier_name: "پست پیشتاز",
              tracking_number: "NP123456789IR",
              status: "shipped",
              shipped_at: "2026-11-23T12:00:00",
              delivered_at: null,
            },
          ]),
        },
      ],
    };
    const mapped = mapCustomerOrder(shipped);
    expect(mapped.stage).toBe("shipped");
    expect(mapped.tracking?.tracking_number).toBe("NP123456789IR");
    expect(mapped.status_message).toContain("NP123456789IR");
  });

  it("enforces ownership on detail reads", async () => {
    mockWc.mockResolvedValue({ ...order, customer_id: 8 });
    await expect(getWooCustomerOrder("7", "99")).rejects.toMatchObject({ status: 404 });
  });

  it("returns only the signed-in customer's orders", async () => {
    mockWc.mockResolvedValue([order, { ...order, id: 100, customer_id: 8 }]);
    const orders = await listWooCustomerOrders("7");
    expect(orders.map((row) => row.id)).toEqual([99]);
    expect(mockWc.mock.calls[0][1]?.query).toMatchObject({ customer: 7 });
  });

  it("rejects a non-numeric order id", async () => {
    await expect(getWooCustomerOrder("7", "abc")).rejects.toMatchObject({ status: 404 });
  });
});