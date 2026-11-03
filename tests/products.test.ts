import { describe, expect, it } from "vitest";
import { filterProductsByCategory, getProductBySlug, products } from "@/data/products";

describe("product catalog", () => {
  it("contains unique product ids and slugs", () => {
    const ids = products.map((product) => product.id);
    const slugs = products.map((product) => product.slug);

    expect(new Set(ids).size).toBe(ids.length);
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  it("contains complete, valid product data", () => {
    for (const product of products) {
      expect(product.id).toBeTruthy();
      expect(product.name).toBeTruthy();
      expect(product.slug).toBeTruthy();
      expect(Number.isInteger(product.price)).toBe(true);
      expect(product.price).toBeGreaterThanOrEqual(0);
      expect(product.images.length).toBeGreaterThan(0);
      expect(product.images.every((image) => image.startsWith("https://"))).toBe(true);
      expect(product.availableColors.length).toBeGreaterThan(0);
      expect(product.availableColors.every((color) => color.name && color.value)).toBe(true);
      expect(product.dimensions.frameWidth).toBeGreaterThan(0);
      expect(product.dimensions.bridgeWidth).toBeGreaterThan(0);
      expect(product.dimensions.templeLength).toBeGreaterThan(0);
    }
  });

  it("filters products by each storefront category", () => {
    expect(filterProductsByCategory("sunglasses").map((product) => product.slug)).toEqual([
      "sahand-black",
      "darya-silver",
    ]);
    expect(filterProductsByCategory("optical").map((product) => product.slug)).toEqual([
      "baran-clear",
      "arvand-grey",
    ]);
    expect(filterProductsByCategory("limited").map((product) => product.slug)).toEqual([
      "mah-number-five",
      "nava-earth",
    ]);
    expect(filterProductsByCategory("all")).toHaveLength(products.length);
  });

  it("resolves known slugs and rejects unknown ones", () => {
    expect(getProductBySlug("sahand-black")?.id).toBe("sahand-01");
    expect(getProductBySlug("does-not-exist")).toBeUndefined();
  });
});
