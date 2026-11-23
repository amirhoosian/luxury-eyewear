// @vitest-environment node

import { describe, expect, it, afterEach } from "vitest";
import { mapStoreProduct, type WooStoreProduct } from "@/lib/woocommerce/mappers";
import { backendName, isWooCommerce } from "@/lib/woocommerce/env";

const sample: WooStoreProduct = {
  id: 42,
  name: "عینک آفتابی اویاتور",
  slug: "aviator-classic",
  permalink: "https://shop.example/product/aviator-classic",
  short_description: "کوتاه",
  description: "توضیح کامل",
  is_on_sale: true,
  is_in_stock: true,
  prices: { price: 1090000, regular_price: 1290000, sale_price: 1090000, currency_code: "IRT" },
  images: [
    { id: 1, src: "https://shop.example/img/a.jpg", name: "a", alt: "الف" },
    { id: 2, src: "https://shop.example/img/b.jpg", name: "b", alt: "ب" },
  ],
  categories: [{ id: 3, name: "عینک آفتابی", slug: "sunglasses" }],
  brands: [{ id: 9, name: "Aurora", slug: "aurora" }],
  attributes: [
    { id: 1, name: "Color", taxonomy: "pa_color", terms: [{ id: 11, name: "طلایی", slug: "gold" }] },
    { id: 2, name: "جنس فریم", terms: [{ id: 12, name: "فلز", slug: "metal" }] },
  ],
};

describe("woocommerce product mapping", () => {
  it("maps a Store API product to the storefront Product shape", () => {
    const product = mapStoreProduct(sample);
    expect(product.id).toBe("42");
    expect(product.name).toBe("عینک آفتابی اویاتور");
    expect(product.slug).toBe("aviator-classic");
    expect(product.price).toBe(1090000);
    expect(product.basePrice).toBe(1290000);
    expect(product.onSale).toBe(true);
    expect(product.images).toEqual([
      "https://shop.example/img/a.jpg",
      "https://shop.example/img/b.jpg",
    ]);
    expect(product.category).toBe("sunglasses");
    expect(product.categoryLabel).toBe("عینک آفتابی");
    expect(product.brand).toBe("Aurora");
    expect(product.brandSlug).toBe("aurora");
    expect(product.inStock).toBe(true);
  });

  it("converts Store API minor units using currency_minor_unit", () => {
    const product = mapStoreProduct({
      ...sample,
      prices: {
        price: 180000000,
        regular_price: 180000000,
        sale_price: 170000000,
        currency_code: "IRT",
        currency_minor_unit: 2,
      },
    });
    expect(product.price).toBe(1700000);
    expect(product.basePrice).toBe(1800000);
    expect(product.onSale).toBe(true);
  });

  it("does not convert when currency_minor_unit is absent (legacy major-unit data)", () => {
    const product = mapStoreProduct(sample);
    expect(product.price).toBe(1090000);
    expect(product.basePrice).toBe(1290000);
  });

  it("extracts color swatches from the Color attribute", () => {
    const product = mapStoreProduct(sample);
    expect(product.availableColors).toEqual([{ name: "طلایی", value: "#565a56" }]);
  });

  it("derives specification pairs from attributes", () => {
    const product = mapStoreProduct(sample);
    expect(product.specifications).toContainEqual(["جنس فریم", "فلز"]);
  });

  it("handles missing images and prices safely", () => {
    const product = mapStoreProduct({ id: 1, name: "x", slug: "x", permalink: "", short_description: null, description: null });
    expect(product.images).toEqual([]);
    expect(product.price).toBe(0);
    expect(product.onSale).toBe(false);
  });
});

describe("backend switch", () => {
  const original = process.env.BACKEND;

  afterEach(() => {
    if (original === undefined) delete process.env.BACKEND;
    else process.env.BACKEND = original;
  });

  it("defaults to directus", () => {
    delete process.env.BACKEND;
    expect(backendName()).toBe("directus");
    expect(isWooCommerce()).toBe(false);
  });

  it("selects woocommerce when BACKEND=woocommerce", () => {
    process.env.BACKEND = "woocommerce";
    expect(backendName()).toBe("woocommerce");
    expect(isWooCommerce()).toBe(true);
  });

  it("falls back to directus for unknown values", () => {
    process.env.BACKEND = "nonsense";
    expect(backendName()).toBe("directus");
  });
});