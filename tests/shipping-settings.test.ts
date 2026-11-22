import { describe, expect, it } from "vitest";
import {
  calculateShippingCost,
  methodServesAddress,
  parseRegions,
  parseShippingSettings,
  serializeShippingSettings,
} from "@/lib/shipping/settings";

const input = {
  name_fa: "ارسال با پست",
  name_en: "Postal",
  description: "تحویل با پست",
  cost: "50000",
  free_shipping_threshold: "500000",
  estimated_days: "۲ تا ۳ روز",
  active: true,
  default: true,
  sort_order: 2,
  regions: ["تهران", "کرج"],
};

describe("shipping settings round-trip", () => {
  it("serializes and parses extended settings without losing data", () => {
    const parsed = parseShippingSettings(serializeShippingSettings(input), {
      method_id: "flat_rate",
      method_title: "fallback",
    });
    expect(parsed.title).toBe("ارسال با پست");
    expect(parsed.description).toBe("تحویل با پست");
    expect(parsed.cost).toBe("50000");
    expect(parsed.free_shipping_threshold).toBe("500000");
    expect(parsed.estimated_days).toBe("۲ تا ۳ روز");
    expect(parsed.active).toBe(true);
    expect(parsed.is_default).toBe(true);
    expect(parsed.sort_order).toBe(2);
    expect(parsed.regions).toEqual(["تهران", "کرج"]);
  });

  it("reads WooCommerce { value } setting objects", () => {
    const parsed = parseShippingSettings(
      {
        title: { value: "پیک" },
        cost: { value: "0" },
        onyx_active: { value: "0" },
      },
      { method_id: "flat_rate", method_title: "fallback" },
    );
    expect(parsed.title).toBe("پیک");
    expect(parsed.cost).toBe("0");
    expect(parsed.active).toBe(false);
  });
});

describe("parseRegions", () => {
  it("splits Persian commas, pipes and newlines and de-duplicates", () => {
    expect(parseRegions("تهران، کرج|تهران\n1000")).toEqual(["تهران", "کرج", "1000"]);
  });
});

describe("calculateShippingCost", () => {
  it("treats an empty cost as requiring manual confirmation", () => {
    expect(calculateShippingCost({ cost: "", free_shipping_threshold: null }, 100)).toEqual({
      amount: 0,
      free: false,
      requires_confirmation: true,
    });
  });

  it("treats a zero cost as free", () => {
    expect(calculateShippingCost({ cost: "0", free_shipping_threshold: null }, 100)).toEqual({
      amount: 0,
      free: true,
      requires_confirmation: false,
    });
  });

  it("returns the flat cost below the free-shipping threshold", () => {
    expect(calculateShippingCost({ cost: "50000", free_shipping_threshold: "500000" }, 100)).toEqual({
      amount: 50000,
      free: false,
      requires_confirmation: false,
    });
  });

  it("applies the free-shipping threshold at or above it", () => {
    expect(calculateShippingCost({ cost: "50000", free_shipping_threshold: "500000" }, 600000)).toEqual({
      amount: 0,
      free: true,
      requires_confirmation: false,
    });
  });

  it("does not silently free an invalid cost", () => {
    expect(calculateShippingCost({ cost: "abc", free_shipping_threshold: null }, 100).requires_confirmation).toBe(true);
  });
});

describe("methodServesAddress", () => {
  it("serves everywhere when no regions are configured", () => {
    expect(methodServesAddress({ regions: [] }, { city: "تهران", postal_code: "" })).toBe(true);
  });

  it("matches a configured city", () => {
    expect(methodServesAddress({ regions: ["تهران"] }, { city: "تهران", postal_code: "" })).toBe(true);
  });

  it("matches a postcode prefix", () => {
    expect(methodServesAddress({ regions: ["1000"] }, { city: "کرج", postal_code: "10001234" })).toBe(true);
  });

  it("rejects an unsupported area", () => {
    expect(methodServesAddress({ regions: ["تهران"] }, { city: "کرج", postal_code: "3100" })).toBe(false);
  });
});