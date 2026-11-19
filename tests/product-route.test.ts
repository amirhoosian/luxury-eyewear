import { describe, expect, it, vi } from "vitest";
import type { Product } from "@/types";

vi.mock("next/navigation", () => ({
  notFound: () => { throw new Error("NEXT_NOT_FOUND"); },
}));

const sampleProduct: Product = {
  id: "1",
  name: "سهند مشکی",
  slug: "sahand-black",
  price: 12800000,
  basePrice: 12800000,
  onSale: false,
  images: [],
  category: "sunglasses",
  categoryLabel: "عینک آفتابی",
  description: "فریمی معماری‌شده با خطوطی آرام و شیشه‌های دودی؛ برای روزهایی که جزئیات، حرف اول را می‌زنند.",
  brand: "Aurora",
  brandSlug: "aurora",
  specifications: [],
  availableColors: [],
  isFeatured: false,
  inStock: true,
  stockQuantity: 10,
};

vi.mock("@/services/catalog", () => ({
  getProductBySlug: vi.fn(async (slug: string) => (slug === "sahand-black" ? sampleProduct : undefined)),
  getRelatedProducts: vi.fn(async () => []),
}));

import { ProductContent, generateMetadata } from "@/app/product/[slug]/page";

describe("product route", () => {
  it("generates Persian metadata for a known product", async () => {
    const metadata = await generateMetadata({ params: Promise.resolve({ slug: "sahand-black" }) });
    expect(metadata.title).toBe("سهند مشکی | ONYX SHOP");
    expect(metadata.description).toContain("فریمی");
  });

  it("returns not-found behavior for an unknown slug", async () => {
    await expect(ProductContent({ params: Promise.resolve({ slug: "unknown-product" }) })).rejects.toThrow("NEXT_NOT_FOUND");
  });
});
