import { describe, expect, it } from "vitest";
import type { CommerceAddress } from "@/lib/directus/types";
import {
  addressSignature,
  deleteAddress,
  readAddressStore,
  setDefaultAddress,
  toShippingAddress,
  upsertAddress,
  writeAddressStore,
} from "@/lib/woocommerce/address-store";
import type { ShippingAddress } from "@/lib/shipping/types";

function address(overrides: Partial<CommerceAddress> = {}): CommerceAddress {
  return {
    id: 1,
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
    ...overrides,
  };
}

const input: ShippingAddress = {
  recipient_name: "سارا محمدی",
  phone: "09121234567",
  country: "IR",
  province: "اصفهان",
  city: "اصفهان",
  neighborhood: null,
  address_line1: "خیابان چهارباغ، پلاک ۲۰",
  address_line2: null,
  building_number: "20",
  unit_number: "1",
  postal_code: "9876543210",
  instructions: null,
  latitude: null,
  longitude: null,
  location_source: null,
};

describe("customer address book", () => {
  it("migrates the legacy single-address blob", () => {
    const legacy = address({ id: 0, is_default: true });
    const addresses = readAddressStore(null, JSON.stringify(legacy));
    expect(addresses).toHaveLength(1);
    expect(addresses[0]).toMatchObject({ id: 1, recipient_name: "علی رضایی", is_default: true });
  });

  it("keeps multiple addresses and exactly one default", () => {
    const stored = writeAddressStore([
      address({ id: 1, is_default: true }),
      address({ id: 2, recipient_name: "مریم رضایی", address_line1: "خیابان انقلاب، پلاک ۵", is_default: true }),
    ]);
    const addresses = readAddressStore(JSON.stringify(stored));
    expect(addresses).toHaveLength(2);
    expect(addresses.filter((entry) => entry.is_default)).toHaveLength(1);
    expect(addresses[0].is_default).toBe(true);
  });

  it("deduplicates repeated submissions of the same address", () => {
    const first = upsertAddress([], input);
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    expect(first.created).toBe(true);

    const repeat = upsertAddress(first.addresses, input);
    expect(repeat.ok).toBe(true);
    if (!repeat.ok) return;
    expect(repeat.duplicate).toBe(true);
    expect(repeat.addresses).toHaveLength(1);
  });

  it("updates an existing address without changing its identity", () => {
    const created = upsertAddress([], input);
    if (!created.ok) throw new Error("setup failed");
    const updated = upsertAddress(
      created.addresses,
      { ...input, address_line1: "خیابان چهارباغ، پلاک ۲۵", unit_number: "4" },
      created.address.id,
    );
    expect(updated.ok).toBe(true);
    if (!updated.ok) return;
    expect(updated.created).toBe(false);
    expect(updated.address.id).toBe(created.address.id);
    expect(updated.address.address_line1).toContain("۲۵");
    expect(updated.addresses).toHaveLength(1);
  });

  it("rejects an unknown address id", () => {
    const result = upsertAddress([address()], input, 999);
    expect(result).toEqual({ ok: false, reason: "not_found" });
  });

  it("deletes an address and promotes a new default", () => {
    const addresses = [
      address({ id: 1, is_default: true }),
      address({ id: 2, recipient_name: "مریم رضایی", address_line1: "خیابان انقلاب، پلاک ۵", is_default: false }),
    ];
    const next = deleteAddress(addresses, 1);
    expect(next).toHaveLength(1);
    expect(next[0]).toMatchObject({ id: 2, is_default: true });
  });

  it("sets a default explicitly", () => {
    const addresses = [address({ id: 1, is_default: true }), address({ id: 2, is_default: false })];
    const next = setDefaultAddress(addresses, 2);
    expect(next.find((entry) => entry.id === 2)?.is_default).toBe(true);
    expect(next.filter((entry) => entry.is_default)).toHaveLength(1);
  });

  it("produces a stable signature independent of default/id/instructions", () => {
    const a = address({ id: 1, is_default: true, instructions: "zange" });
    const b = address({ id: 2, is_default: false, instructions: "other" });
    expect(addressSignature(a)).toBe(addressSignature(b));
  });

  it("converts a stored address into the validated shipping shape", () => {
    expect(toShippingAddress(address())).toMatchObject({
      recipient_name: "علی رضایی",
      phone: "09121234567",
      city: "تهران",
      address_line1: "خیابان ولیعصر، پلاک ۱۰",
      postal_code: "1234567890",
    });
  });
});