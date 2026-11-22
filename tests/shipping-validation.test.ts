import { describe, expect, it } from "vitest";
import {
  normalizePhone,
  normalizePostalCode,
  validateShippingAddress,
  validateShippingArea,
  validateShippingMethodInput,
} from "@/lib/shipping/validation";

const validAddress = {
  recipient_name: "علی رضایی",
  phone: "09121234567",
  province: "تهران",
  city: "تهران",
  neighborhood: "سعادت‌آباد",
  address_line1: "خیابان ولیعصر، کوچه بهار، پلاک ۱۰",
  building_number: "10",
  unit_number: "3",
  postal_code: "1234567890",
  instructions: "زنگ واحد ۳",
  latitude: 35.6892,
  longitude: 51.389,
  location_source: "gps",
};

describe("shipping address validation", () => {
  it("accepts a complete address and normalizes digits", () => {
    const result = validateShippingAddress({ ...validAddress, phone: "۰۹۱۲۱۲۳۴۵۶۷", postal_code: "۱۲۳۴۵۶۷۸۹۰" });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.phone).toBe("09121234567");
      expect(result.value.postal_code).toBe("1234567890");
      expect(result.value.location_source).toBe("gps");
    }
  });

  it("requires a recipient, phone and address", () => {
    const result = validateShippingAddress({ ...validAddress, recipient_name: "", phone: "", address_line1: "" });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.recipient_name).toBeTruthy();
      expect(result.errors.phone).toBeTruthy();
      expect(result.errors.address_line1).toBeTruthy();
    }
  });

  it("rejects an invalid mobile number", () => {
    const result = validateShippingAddress({ ...validAddress, phone: "12345" });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.phone).toContain("معتبر نیست");
  });

  it("rejects an invalid postal code when provided", () => {
    const result = validateShippingAddress({ ...validAddress, postal_code: "123" });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.postal_code).toBeTruthy();
  });

  it("requires both coordinates", () => {
    const result = validateShippingAddress({ ...validAddress, longitude: null });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.latitude).toBeTruthy();
  });

  it("rejects out-of-range coordinates", () => {
    const result = validateShippingAddress({ ...validAddress, latitude: 120 });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.latitude).toBeTruthy();
  });
});

describe("shipping area validation", () => {
  it("quotes with city only", () => {
    expect(validateShippingArea({ city: "تهران" }).ok).toBe(true);
  });

  it("requires a city", () => {
    const result = validateShippingArea({});
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.city).toBeTruthy();
  });
});

describe("shipping method validation", () => {
  it("accepts a flat-rate method with an empty cost", () => {
    const result = validateShippingMethodInput({
      name_fa: "ارسال با پست",
      method_id: "flat_rate",
      cost: "",
      sort_order: 1,
      regions: ["تهران"],
    });
    expect(result.ok).toBe(true);
  });

  it("rejects a negative cost", () => {
    const result = validateShippingMethodInput({ name_fa: "پست", cost: "-1" });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.cost).toBeTruthy();
  });

  it("rejects unsupported method types", () => {
    const result = validateShippingMethodInput({ name_fa: "پست", method_id: "carrier_api" });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.method_id).toBeTruthy();
  });

  it("rejects a negative sort order", () => {
    const result = validateShippingMethodInput({ name_fa: "پست", sort_order: -2 });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.sort_order).toBeTruthy();
  });
});

describe("digit normalization", () => {
  it("converts Persian and Arabic digits", () => {
    expect(normalizePhone("٠٩١٢١٢٣٤٥٦٧")).toBe("09121234567");
    expect(normalizePostalCode("۱۲۳۴۵۶۷۸۹۰")).toBe("1234567890");
  });
});