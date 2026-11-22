import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

vi.mock("@/lib/woocommerce/client", () => ({
  wcRequest: vi.fn(),
  WcApiError: class WcApiError extends Error {},
}));

import { wcRequest } from "@/lib/woocommerce/client";
import { createWooOrder } from "@/lib/woocommerce/orders";
import type { CommerceAddress } from "@/lib/directus/types";

const mockWc = vi.mocked(wcRequest);

const address: CommerceAddress = {
  id: 0,
  recipient_name: "علی رضایی",
  phone: "09121234567",
  country: "IR",
  province: "تهران",
  city: "تهران",
  neighborhood: "سعادت‌آباد",
  address_line1: "خیابان ولیعصر، پلاک ۱۰",
  address_line2: null,
  building_number: "10",
  unit_number: "3",
  postal_code: "1234567890",
  instructions: "زنگ واحد ۳",
  latitude: 35.6892,
  longitude: 51.389,
  location_source: "gps",
  is_default: true,
};

beforeEach(() => {
  mockWc.mockReset();
});

describe("createWooOrder", () => {
  it("creates a pending manual-transfer order", async () => {
    mockWc.mockResolvedValue({ id: 99, number: "ONX-99", total: "50000", status: "pending" });

    const order = await createWooOrder({
      customerId: "7",
      email: "owner@example.com",
      address,
      items: [{ product_id: 22, variation_id: null, quantity: 1 }],
      shipping: { method_id: "flat_rate", method_title: "ارسال با پست", total: "50000" },
      clientOrderId: "client-1",
      location: { latitude: 35.6892, longitude: 51.389, source: "gps" },
    });

    expect(order.number).toBe("ONX-99");
    const body = mockWc.mock.calls[0][1]?.body as Record<string, unknown>;
    expect(body.status).toBe("pending");
    expect(body.set_paid).toBe(false);
    expect(body.payment_method).toBe("bacs");
    expect(body.customer_id).toBe(7);
    expect(body.line_items).toEqual([{ product_id: 22, variation_id: undefined, quantity: 1 }]);
    expect(body.shipping_lines).toEqual([
      { method_id: "flat_rate", method_title: "ارسال با پست", total: "50000" },
    ]);
    expect((body.meta_data as { key: string }[]).some((entry) => entry.key === "onyx_client_order_id")).toBe(true);
    expect((body.meta_data as { key: string }[]).some((entry) => entry.key === "onyx_location")).toBe(true);
  });

  it("omits the shipping line and explains confirmation when the cost is pending", async () => {
    mockWc.mockResolvedValue({ id: 100, number: "ONX-100", total: "0", status: "pending" });

    await createWooOrder({
      customerId: "7",
      email: "owner@example.com",
      address,
      items: [{ product_id: 22, variation_id: null, quantity: 1 }],
      shipping: null,
      shippingRequiresConfirmation: true,
    });

    const body = mockWc.mock.calls[0][1]?.body as Record<string, unknown>;
    expect(body.shipping_lines).toBeUndefined();
    expect(body.customer_note).toContain("پس از هماهنگی");
  });

  it("passes a discount code through to WooCommerce", async () => {
    mockWc.mockResolvedValue({ id: 101, number: "ONX-101", total: "45000", status: "pending" });

    await createWooOrder({
      customerId: "7",
      email: "owner@example.com",
      address,
      items: [{ product_id: 22, variation_id: null, quantity: 1 }],
      shipping: { method_id: "flat_rate", method_title: "پست", total: "0" },
      discountCode: "WELCOME",
    });

    const body = mockWc.mock.calls[0][1]?.body as Record<string, unknown>;
    expect(body.coupon_lines).toEqual([{ code: "WELCOME" }]);
  });
});