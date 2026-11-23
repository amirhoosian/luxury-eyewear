import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import {
  buildPaymentInfo,
  normaliseAccounts,
  type WooGateway,
} from "@/lib/woocommerce/payment-info";

const gateway: WooGateway = {
  id: "bacs",
  enabled: true,
  settings: {
    enabled: { value: "yes" },
    title: { value: "انتقال بانکی" },
    description: { value: "پرداخت به کارت فروشگاه" },
    instructions: { value: "پس از واریز، رسید را بارگذاری کنید." },
  },
};

describe("manual payment information", () => {
  it("uses the configured WooCommerce BACS accounts", () => {
    const info = buildPaymentInfo(gateway, [
      {
        account_name: "فروشگاه آنیکس",
        bank_name: "بانک ملت",
        account_number: "6104337812345678",
        sort_code: null,
        iban: "IR123456789012345678901234",
        bic: null,
      },
    ]);

    expect(info.enabled).toBe(true);
    expect(info.configured).toBe(true);
    expect(info.missing_configuration).toBe(false);
    expect(info.accounts).toHaveLength(1);
    expect(info.accounts[0]).toMatchObject({
      account_name: "فروشگاه آنیکس",
      account_number: "6104337812345678",
    });
    expect(info.message).toBeNull();
  });

  it("does not fabricate card details when configuration is missing", () => {
    const info = buildPaymentInfo(gateway, []);
    expect(info.accounts).toEqual([]);
    expect(info.configured).toBe(false);
    expect(info.missing_configuration).toBe(true);
    expect(info.message).toContain("تکمیل نشده");
    expect(JSON.stringify(info)).not.toMatch(/\b\d{16}\b/);
  });

  it("handles a disabled gateway explicitly", () => {
    const info = buildPaymentInfo({ ...gateway, enabled: false, settings: { ...gateway.settings, enabled: { value: "no" } } }, []);
    expect(info.enabled).toBe(false);
    expect(info.message).toContain("فعال نیست");
  });

  it("recognises payment details embedded in the instructions", () => {
    const info = buildPaymentInfo(
      { ...gateway, settings: { ...gateway.settings, instructions: { value: "کارت: 6037 9999 1234 5678" } } },
      [],
    );
    expect(info.configured).toBe(true);
    expect(info.missing_configuration).toBe(false);
  });

  it("parses account arrays stored as JSON strings", () => {
    const accounts = normaliseAccounts(
      JSON.stringify([{ account_name: "حساب فروشگاه", account_number: "1234567890" }]),
    );
    expect(accounts).toHaveLength(1);
    expect(accounts[0].account_number).toBe("1234567890");
  });

  it("ignores malformed account data instead of inventing values", () => {
    expect(normaliseAccounts("not-json")).toEqual([]);
    expect(normaliseAccounts([{}, { account_name: "" }])).toEqual([]);
  });
});