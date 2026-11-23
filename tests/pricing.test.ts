import { describe, expect, it } from "vitest";
import { calculateSubtotal } from "@/context/cartUtils";
import { formatPrice } from "@/utils/format";
import { mapStoreProduct } from "@/lib/woocommerce/mappers";
import { products } from "@/data/products";

describe("Toman pricing", () => {
  it("formats 1,800,000 Toman without an extra factor of 100", () => {
    const formatted = formatPrice(1800000);
    expect(formatted).toContain("۱٬۸۰۰٬۰۰۰");
    expect(formatted).toContain("تومان");
    expect(formatted).not.toContain("۱۸۰٬۰۰۰٬۰۰۰");
  });

  it("maps a Store API minor-unit price to major units exactly once", () => {
    const product = mapStoreProduct({
      id: 22,
      name: "Dior Round",
      slug: "dior-round",
      permalink: "",
      short_description: null,
      description: null,
      prices: {
        price: 180000000,
        regular_price: 180000000,
        sale_price: null,
        currency_code: "IRT",
        currency_minor_unit: 2,
      },
    });
    expect(product.price).toBe(1800000);
    expect(product.basePrice).toBe(1800000);
  });

  it("keeps cart and checkout totals in the same major unit", () => {
    const product = { ...products[0], price: 1800000, basePrice: 1800000 };
    const subtotal = calculateSubtotal([
      { product, quantity: 2, selectedColor: null, variantId: null },
    ]);
    expect(subtotal).toBe(3600000);
    expect(formatPrice(subtotal)).toContain("۳٬۶۰۰٬۰۰۰");
  });
});
