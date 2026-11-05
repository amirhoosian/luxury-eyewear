// @vitest-environment node

import { describe, expect, it } from "vitest";
import { mapProduct, assetUrl, effectivePrice } from "@/lib/directus/mappers";
import { validateEmail, validatePassword } from "@/services/auth";
import type { DirectusProduct } from "@/lib/directus/types";

const BASE = "https://eyewear.ro6ot.ir";

const productRow: DirectusProduct = {
  id: 1,
  slug: "aviator-classic",
  name_fa: "عینک آفتابی اویاتور کلاسیک",
  name_en: "Aviator Classic",
  description_fa: "توضیح فارسی",
  description_en: null,
  sku: "AV-1",
  price: "1290000.00",
  sale_price: "1090000.00",
  stock_quantity: 10,
  availability: "in_stock",
  is_featured: true,
  status: "published",
  frame_material: "فلز",
  frame_shape: "اویاتور",
  lens_type: null,
  lens_color: "دودی",
  frame_color: null,
  target_audience: null,
  brand_id: { id: 1, slug: "aurora", name_fa: "Aurora", name_en: "Aurora" },
  category_id: { id: 1, slug: "sunglasses", name_fa: "عینک آفتابی", name_en: "Sunglasses" },
  images: [
    { id: 1, sort: 2, image: "bbbb", alt_text_fa: null, alt_text_en: null },
    { id: 2, sort: 1, image: "aaaa", alt_text_fa: null, alt_text_en: null },
  ],
  variants: [
    { id: 7, name_fa: "طلایی", name_en: "Gold", price: null, sale_price: null, stock_quantity: 3, attributes: { color: "#c9a76a" } },
  ],
};

describe("directus product mapping", () => {
  it("maps a product row to the storefront shape with sorted asset URLs", () => {
    const product = mapProduct(productRow, BASE);
    expect(product.id).toBe("1");
    expect(product.name).toBe("عینک آفتابی اویاتور کلاسیک");
    expect(product.price).toBe(1090000);
    expect(product.basePrice).toBe(1290000);
    expect(product.onSale).toBe(true);
    expect(product.images).toEqual([
      `${BASE}/assets/aaaa`,
      `${BASE}/assets/bbbb`,
    ]);
    expect(product.brand).toBe("Aurora");
    expect(product.brandSlug).toBe("aurora");
    expect(product.categoryLabel).toBe("عینک آفتابی");
    expect(product.inStock).toBe(true);
    expect(product.specifications).toContainEqual(["جنس فریم", "فلز"]);
  });

  it("maps variants to selectable colors with variant ids", () => {
    const product = mapProduct(productRow, BASE);
    expect(product.availableColors).toEqual([{ name: "طلایی", value: "#c9a76a", variantId: 7 }]);
  });

  it("builds resized asset urls and tolerates missing images", () => {
    expect(assetUrl(BASE, "abc", { width: 400 })).toBe(`${BASE}/assets/abc?width=400&format=webp`);
    expect(assetUrl(BASE, null)).toBeNull();
    expect(mapProduct({ ...productRow, images: [] }, BASE).images).toEqual([]);
  });

  it("parses Directus money strings consistently", () => {
    expect(effectivePrice("1290000.00", null)).toBe(1290000);
    expect(effectivePrice("1290000.00", "0.00")).toBe(0);
  });
});

describe("auth validation rules", () => {
  it("validates email formats with Persian messages", () => {
    expect(validateEmail("")).toBe("ایمیل را وارد کنید.");
    expect(validateEmail("not-an-email")).toBe("قالب ایمیل معتبر نیست.");
    expect(validateEmail("sara@example.com")).toBeUndefined();
  });

  it("requires long passwords with letters and digits", () => {
    expect(validatePassword("short1")).toContain("۱۲");
    expect(validatePassword("onlyletterslong")).toContain("حرف و عدد");
    expect(validatePassword("goodpassword123")).toBeUndefined();
  });
});
