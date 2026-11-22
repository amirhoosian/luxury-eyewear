import { describe, expect, it } from "vitest";
import { AppError, errorCode, errorStatus, toUserMessage } from "@/lib/errors/messages";

const NETWORK = "ارتباط با سرور برقرار نشد";
const SERVER = "این عملیات انجام نشد";

describe("toUserMessage", () => {
  it("preserves an AppError message and fields", () => {
    expect(toUserMessage(new AppError("هزینهٔ ارسال نامعتبر است.", { code: "validation" }))).toBe(
      "هزینهٔ ارسال نامعتبر است.",
    );
    expect(
      toUserMessage(new AppError("fields", { code: "validation", fields: { phone: "شماره موبایل واردشده معتبر نیست." } })),
    ).toBe("شماره موبایل واردشده معتبر نیست.");
  });

  it("preserves deliberate Persian messages from domain errors", () => {
    const error = Object.assign(new Error("هزینهٔ ارسال باید عددی نامنفی باشد."), {
      name: "ShippingConfigError",
    });
    expect(toUserMessage(error)).toBe("هزینهٔ ارسال باید عددی نامنفی باشد.");
  });

  it("maps known WooCommerce backend codes", () => {
    expect(toUserMessage({ code: "woocommerce_rest_cart_invalid_product" })).toContain("موجود نیست");
    expect(toUserMessage({ code: "woocommerce_rest_invalid_shipping_option" })).toContain("روش ارسال");
  });

  it("maps network and timeout failures", () => {
    expect(toUserMessage(new TypeError("Failed to fetch"))).toContain(NETWORK);
    const abort = Object.assign(new Error("aborted"), { name: "AbortError" });
    expect(toUserMessage(abort)).toContain("زمان");
  });

  it("returns the first validation field error", () => {
    expect(toUserMessage({ errors: { phone: "شماره موبایل واردشده معتبر نیست." } })).toBe(
      "شماره موبایل واردشده معتبر نیست.",
    );
  });

  it("never leaks raw backend text to users", () => {
    const message = toUserMessage({ message: "SQLSTATE[42S02]: Table 'wp_options' doesn't exist" });
    expect(message).not.toContain("SQLSTATE");
    expect(message).toContain(SERVER);
  });

  it("uses the fallback when provided for unknown errors", () => {
    expect(toUserMessage({ message: "weird internal detail" }, "ذخیره آدرس ممکن نشد.")).toBe(
      "ذخیره آدرس ممکن نشد.",
    );
  });
});

describe("error helpers", () => {
  it("reads status and codes from AppError", () => {
    const error = new AppError("x", { status: 409, code: "conflict", backendCode: "woocommerce_rest_cart_invalid_key" });
    expect(errorStatus(error)).toBe(409);
    expect(errorCode(error)).toBe("conflict");
  });

  it("maps backend codes to stable codes", () => {
    expect(errorCode({ code: "woocommerce_rest_cart_invalid_product" })).toBe("business_rule");
    expect(errorCode({ code: "woocommerce_rest_authentication_error" })).toBe("auth");
  });

  it("defaults to a 502 server error", () => {
    expect(errorStatus(new Error("boom"))).toBe(502);
    expect(errorCode(new Error("boom"))).toBe("server");
  });
});