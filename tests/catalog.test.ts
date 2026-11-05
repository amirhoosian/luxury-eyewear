// @vitest-environment node

import { describe, expect, it } from "vitest";
import { getBestsellingProducts, getCatalogFacets, getFeaturedProducts, getRelatedProducts, listProducts } from "@/services/catalog";
import { requestLogin, requestNewPassword, requestRegistration } from "@/services/auth";

describe("catalog service", () => {
  it("filters products by category, brand, and query", () => {
    expect(listProducts({ category: "optical" }).every((product) => product.category === "optical")).toBe(true);
    expect(listProducts({ brand: "ماه" }).every((product) => product.brand === "ماه")).toBe(true);
    expect(listProducts({ query: "سهند" }).map((product) => product.slug)).toEqual(["sahand-black"]);
    expect(listProducts({ category: "optical", query: "سهند" }).length).toBe(0);
  });

  it("sorts by price ascending and descending", () => {
    const ascending = listProducts({ sort: "price-asc" }).map((product) => product.price);
    const descending = listProducts({ sort: "price-desc" }).map((product) => product.price);
    expect([...ascending].sort((a, b) => a - b)).toEqual(ascending);
    expect([...descending].sort((a, b) => b - a)).toEqual(descending);
  });

  it("provides facets and curated selections", () => {
    const facets = getCatalogFacets();
    expect(facets.brands.length).toBeGreaterThan(1);
    expect(facets.categories.map((category) => category.key)).toContain("sunglasses");
    expect(getFeaturedProducts().every((product) => product.isFeatured)).toBe(true);
    expect(getBestsellingProducts()).toHaveLength(4);
  });

  it("returns related products without the product itself", () => {
    const base = listProducts()[0];
    const related = getRelatedProducts(base, 4);
    expect(related).toHaveLength(4);
    expect(related.some((product) => product.id === base.id)).toBe(false);
  });
});

describe("demo auth service", () => {
  it("rejects invalid login fields with Persian messages", async () => {
    const result = await requestLogin("not-an-email", "");
    expect(result.success).toBe(false);
    expect(result.fieldErrors?.email).toBe("قالب ایمیل معتبر نیست.");
    expect(result.fieldErrors?.password).toBe("رمز عبور را وارد کنید.");
  });

  it("validates registration confirmation and password strength", async () => {
    const result = await requestRegistration("سارا", "sara@example.com", "short", "other");
    expect(result.success).toBe(false);
    expect(result.fieldErrors?.password).toContain("۸");
    expect(result.fieldErrors?.confirmPassword).toBe("تکرار رمز عبور با رمز عبور یکسان نیست.");
  });

  it("accepts a valid registration as a demo session", async () => {
    const result = await requestRegistration("سارا احمدی", "sara@example.com", "secret123", "secret123");
    expect(result.success).toBe(true);
    expect(result.user).toEqual({ name: "سارا احمدی", email: "sara@example.com", phone: "" });
  });

  it("validates the new password form", async () => {
    const weak = await requestNewPassword("12345678", "12345678");
    expect(weak.fieldErrors?.password).toContain("حرف و عدد");
    const mismatch = await requestNewPassword("secret123", "other123");
    expect(mismatch.fieldErrors?.confirmPassword).toBeTruthy();
  });
});
