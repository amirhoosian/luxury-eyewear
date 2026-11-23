import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

vi.mock("@/lib/woocommerce/client", () => ({
  wcRequest: vi.fn(),
  WcApiError: class WcApiError extends Error {},
}));

import { wcRequest } from "@/lib/woocommerce/client";
import {
  createWooShipment,
  reviewWooPayment,
  transitionWooOrder,
} from "@/lib/woocommerce/admin/order-flow";
import type { WooOrder } from "@/lib/woocommerce/admin/mappers";

const mockWc = vi.mocked(wcRequest);

const actor = { id: "1", email: "owner@example.com", role: "super_admin" as const };

function meta(order: WooOrder, key: string): unknown {
  return (order.meta_data ?? []).find((entry) => entry.key === key)?.value;
}

function metaList<T>(order: WooOrder, key: string): T[] {
  const raw = meta(order, key);
  if (typeof raw !== "string") return Array.isArray(raw) ? (raw as T[]) : [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

let order: WooOrder;

beforeEach(() => {
  order = {
    id: 99,
    number: "ONX-99",
    status: "on-hold",
    total: "50000",
    currency: "IRT",
    customer_id: 7,
    line_items: [],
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
            receipt_file: "private.pdf",
            receipt_name: "receipt.pdf",
            receipt_mime: "application/pdf",
          },
        ]),
      },
      { key: "onyx_shipments", value: JSON.stringify([]) },
      {
        key: "onyx_status_history",
        value: JSON.stringify([
          { at: "2026-11-23T11:00:00", kind: "payment", from: "awaiting_payment", to: "receipt_submitted", actor: "customer:7" },
        ]),
      },
    ],
  };

  mockWc.mockReset();
  mockWc.mockImplementation((async (path: string, options?: { method?: string; body?: unknown }) => {
    const method = options?.method ?? "GET";
    if (path === "/orders/99" && method === "GET") return structuredClone(order);
    if (path === "/orders/99" && method === "PUT") {
      const body = options?.body as { status?: string; meta_data?: { key: string; value: string }[] };
      if (body.status) order = { ...order, status: body.status };
      const metaData = [...(order.meta_data ?? [])];
      for (const entry of body.meta_data ?? []) {
        const index = metaData.findIndex((current) => current.key === entry.key);
        if (index >= 0) metaData[index] = entry;
        else metaData.push(entry);
      }
      order = { ...order, meta_data: metaData };
      return structuredClone(order);
    }
    if (path === "/orders/99/notes") return {};
    throw new Error(`unexpected wcRequest ${method} ${path}`);
  }) as never);
});

describe("WooCommerce admin order flow", () => {
  it("approves a receipt and moves payment/fulfilment forward separately", async () => {
    const updated = await reviewWooPayment(actor, "99", "approve");

    expect(updated.status).toBe("processing");
    expect(meta(updated, "onyx_payment_status")).toBe("approved");
    expect(meta(updated, "onyx_fulfillment_status")).toBe("preparing");
    const payments = metaList<{ status: string; reviewed_by: string; reviewed_at: string }>(updated, "onyx_payments");
    expect(payments[0]).toMatchObject({ status: "approved", reviewed_by: "owner@example.com" });
    expect(payments[0].reviewed_at).toBeTruthy();
    const history = metaList<{ actor: string; to: string }>(updated, "onyx_status_history");
    expect(history.at(-1)).toMatchObject({ to: "approved", actor: "owner@example.com" });
  });

  it("rejects a receipt and returns it to awaiting payment", async () => {
    const updated = await reviewWooPayment(actor, "99", "reject", "تصویر ناخوانا است");

    expect(updated.status).toBe("pending");
    expect(meta(updated, "onyx_payment_status")).toBe("rejected");
    expect(meta(updated, "onyx_fulfillment_status")).toBe("awaiting_payment");
    const payments = metaList<{ status: string; rejection_reason: string }>(updated, "onyx_payments");
    expect(payments[0]).toMatchObject({ status: "rejected", rejection_reason: "تصویر ناخوانا است" });
  });

  it("refuses to review an order that is not awaiting review", async () => {
    order = {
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
        { key: "onyx_fulfillment_status", value: "preparing" },
      ],
    };
    await expect(reviewWooPayment(actor, "99", "approve")).rejects.toMatchObject({ status: 409 });
  });

  it("creates a shipment and marks fulfilment as shipped without marking the order completed", async () => {
    order = {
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
        { key: "onyx_fulfillment_status", value: "preparing" },
      ],
    };
    const updated = await createWooShipment(actor, "99", {
      carrier_name: "پست پیشتاز",
      tracking_number: "NP123IR",
    });

    expect(updated.status).toBe("processing");
    expect(meta(updated, "onyx_fulfillment_status")).toBe("shipped");
    const shipments = metaList<{ carrier_name: string; tracking_number: string }>(updated, "onyx_shipments");
    expect(shipments).toHaveLength(1);
    expect(shipments[0]).toMatchObject({ carrier_name: "پست پیشتاز", tracking_number: "NP123IR" });
  });

  it("refuses shipment before payment approval", async () => {
    await expect(
      createWooShipment(actor, "99", { carrier_name: "پست", tracking_number: "1" }),
    ).rejects.toMatchObject({ status: 409 });
  });

  it("blocks invalid lifecycle transitions", async () => {
    order = {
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
        { key: "onyx_fulfillment_status", value: "preparing" },
      ],
    };
    await expect(transitionWooOrder(actor, "99", "delivered")).rejects.toMatchObject({ status: 409 });
    await expect(transitionWooOrder(actor, "99", "shipped")).rejects.toMatchObject({ status: 409 });
  });

  it("allows preparing → ready_to_ship → shipped → delivered with audit history", async () => {
    order = {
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
        { key: "onyx_fulfillment_status", value: "preparing" },
        {
          key: "onyx_shipments",
          value: JSON.stringify([
            { id: 1, carrier_name: "پست", tracking_number: "NP1", status: "shipped", shipped_at: "2026-11-23T12:00:00", delivered_at: null },
          ]),
        },
      ],
    };

    const ready = await transitionWooOrder(actor, "99", "ready_to_ship");
    expect(meta(ready, "onyx_fulfillment_status")).toBe("ready_to_ship");

    const shipped = await transitionWooOrder(actor, "99", "shipped");
    expect(meta(shipped, "onyx_fulfillment_status")).toBe("shipped");
    expect(shipped.status).toBe("processing");

    const delivered = await transitionWooOrder(actor, "99", "delivered");
    expect(meta(delivered, "onyx_fulfillment_status")).toBe("delivered");
    expect(delivered.status).toBe("completed");

    const history = metaList<{ to: string; actor: string }>(delivered, "onyx_status_history");
    expect(history.map((entry) => entry.to)).toEqual(
      expect.arrayContaining(["ready_to_ship", "shipped", "delivered"]),
    );
    expect(history.slice(-3).every((entry) => entry.actor === "owner@example.com")).toBe(true);
  });
});