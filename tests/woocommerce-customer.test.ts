import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

vi.mock("@/lib/woocommerce/client", () => {
  class WcApiError extends Error {
    readonly status: number;
    readonly code?: string;
    constructor(status: number, message: string, code?: string) {
      super(message);
      this.name = "WcApiError";
      this.status = status;
      this.code = code;
    }
  }
  return { wcRequest: vi.fn(), WcApiError };
});

import { wcRequest } from "@/lib/woocommerce/client";
import { getWooCustomer, mapCustomerAddress, saveWooCustomerAddress } from "@/lib/woocommerce/customer";

const mockWc = vi.mocked(wcRequest);

const customer = {
  id: 7,
  email: "owner@example.com",
  first_name: "علی",
  last_name: "رضایی",
  shipping: {
    first_name: "علی",
    last_name: "رضایی",
    address_1: "خیابان ولیعصر، پلاک ۱۰",
    address_2: "",
    city: "تهران",
    state: "تهران",
    postcode: "1234567890",
    country: "IR",
    phone: "09121234567",
  },
  meta_data: [
    {
      key: "onyx_address",
      value: JSON.stringify({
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
      }),
    },
  ],
};

beforeEach(() => {
  mockWc.mockReset();
});

describe("WooCommerce customer address", () => {
  it("maps shipping fields plus the private ONYX meta", () => {
    const address = mapCustomerAddress(customer);
    expect(address).toMatchObject({
      recipient_name: "علی رضایی",
      phone: "09121234567",
      city: "تهران",
      province: "تهران",
      postal_code: "1234567890",
      neighborhood: "سعادت‌آباد",
      building_number: "10",
      unit_number: "3",
      latitude: 35.6892,
      longitude: 51.389,
      location_source: "gps",
      is_default: true,
    });
  });

  it("returns null when the customer has no address", () => {
    expect(mapCustomerAddress({ id: 7, email: "x@example.com" })).toBeNull();
  });

  it("does not resurrect a deleted last address from the native shipping mirror", () => {
    expect(
      mapCustomerAddress({
        id: 7,
        email: "x@example.com",
        shipping: {
          first_name: "علی",
          last_name: "رضایی",
          address_1: "خیابان ولیعصر، پلاک ۱۰",
          city: "تهران",
          state: "تهران",
          postcode: "1234567890",
          country: "IR",
          phone: "09121234567",
        },
        meta_data: [{ key: "onyx_addresses", value: JSON.stringify({ version: 1, addresses: [] }) }],
      }),
    ).toBeNull();
  });

  it("persists the address and coordinates", async () => {
    mockWc.mockImplementation((async (path: string) => {
      if (path === "/customers/7") return customer;
      return {};
    }) as never);

    const result = await saveWooCustomerAddress("7", {
      recipient_name: "علی رضایی",
      phone: "09121234567",
      province: "تهران",
      city: "تهران",
      neighborhood: "سعادت‌آباد",
      address_line1: "خیابان ولیعصر، پلاک ۱۰",
      building_number: "10",
      unit_number: "3",
      postal_code: "1234567890",
      latitude: 35.6892,
      longitude: 51.389,
      location_source: "gps",
    });

    expect(result.address.latitude).toBe(35.6892);
    expect(result.addresses).toHaveLength(1);
    const put = mockWc.mock.calls.find(([path, options]) => path === "/customers/7" && (options as { method?: string })?.method === "PUT");
    const body = (put?.[1] as { body: { shipping: Record<string, string>; meta_data: { key: string; value: string }[] } }).body;
    expect(body.shipping.address_1).toBe("خیابان ولیعصر، پلاک ۱۰");
    expect(body.meta_data.some((entry) => entry.key === "onyx_addresses")).toBe(true);
  });

  it("rejects an invalid address with a 400", async () => {
    await expect(saveWooCustomerAddress("7", { recipient_name: "", phone: "123" })).rejects.toMatchObject({
      status: 400,
    });
  });

  it("returns null when the customer does not exist", async () => {
    mockWc.mockRejectedValue(Object.assign(new Error("not found"), { status: 404 }));
    expect(await getWooCustomer("7")).toBeNull();
  });
});