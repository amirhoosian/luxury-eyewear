import { describe, expect, it } from "vitest";
import { findShippingMethod, quoteShippingMethods } from "@/lib/shipping/quote";
import type { ShippingMethod, ShippingZone } from "@/lib/shipping/types";

function method(overrides: Partial<ShippingMethod> = {}): ShippingMethod {
  return {
    id: 1,
    zone_id: 0,
    zone_name: "سایر مناطق",
    method_id: "flat_rate",
    name_fa: "ارسال با پست",
    name_en: "Postal",
    description: null,
    cost: "50000",
    estimated_days: "۲ روز",
    free_shipping_threshold: null,
    active: true,
    is_default: false,
    sort_order: 0,
    regions: [],
    available: true,
    ...overrides,
  };
}

const zones: ShippingZone[] = [
  {
    id: 0,
    name: "سایر مناطق",
    order: 0,
    locations: [],
    methods: [
      method({ id: 1, name_fa: "پست", cost: "50000", sort_order: 2 }),
      method({ id: 2, name_fa: "پیک", cost: "100000", sort_order: 1, is_default: true }),
      method({ id: 3, name_fa: "رایگان", cost: "0", active: false }),
      method({ id: 4, name_fa: "ارسال رایگان بالای ۵۰۰", cost: "50000", free_shipping_threshold: "500000", sort_order: 3 }),
      method({ id: 6, name_fa: "پس از هماهنگی", cost: "", sort_order: 4 }),
    ],
  },
  {
    id: 1,
    name: "تهران",
    order: 1,
    locations: [{ code: "IR", type: "country" }],
    methods: [method({ id: 5, zone_id: 1, zone_name: "تهران", name_fa: "پیک تهران", cost: "0", regions: ["تهران"], sort_order: 0 })],
  },
];

describe("quoteShippingMethods", () => {
  it("excludes disabled methods and sorts by sort_order", () => {
    const quote = quoteShippingMethods(zones, { city: "تهران" }, 100);
    expect(quote.methods.map((entry) => entry.id)).toEqual([5, 2, 1, 4, 6]);
    expect(quote.methods.some((entry) => entry.id === 3)).toBe(false);
  });

  it("marks the configured default method", () => {
    const quote = quoteShippingMethods(zones, { city: "تهران" }, 100);
    expect(quote.default_method_id).toBe(2);
  });

  it("excludes methods restricted to another city", () => {
    const quote = quoteShippingMethods(zones, { city: "کرج" }, 100);
    expect(quote.methods.some((entry) => entry.id === 5)).toBe(false);
  });

  it("applies the free-shipping threshold", () => {
    const quote = quoteShippingMethods(zones, { city: "تهران" }, 600000);
    const free = quote.methods.find((entry) => entry.id === 4);
    expect(free?.price).toBe("0");
  });

  it("marks an unconfigured cost as requiring confirmation", () => {
    const quote = quoteShippingMethods(zones, { city: "تهران" }, 100);
    const pending = quote.methods.find((entry) => entry.id === 6);
    expect(pending?.price).toBeNull();
    expect(pending?.requires_confirmation).toBe(true);
  });

  it("returns no methods when none are available", () => {
    const empty: ShippingZone[] = [{ id: 0, name: "خالی", order: 0, locations: [], methods: [] }];
    const quote = quoteShippingMethods(empty, { city: "تهران" }, 100);
    expect(quote.methods).toEqual([]);
    expect(quote.default_method_id).toBeNull();
  });
});

describe("findShippingMethod", () => {
  it("finds a method within its zone", () => {
    const found = findShippingMethod(zones, 5);
    expect(found?.method.id).toBe(5);
    expect(found?.zone.id).toBe(1);
  });

  it("returns null for an unknown id", () => {
    expect(findShippingMethod(zones, 999)).toBeNull();
  });
});