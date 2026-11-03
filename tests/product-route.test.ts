import { describe, expect, it, vi } from "vitest";
import { products } from "@/data/products";

vi.mock("next/navigation", () => ({
  notFound: () => { throw new Error("NEXT_NOT_FOUND"); },
}));

import ProductPage, { generateMetadata, generateStaticParams } from "@/app/product/[slug]/page";

describe("product route", () => {
  it("generates a path for every product", () => {
    expect(generateStaticParams()).toEqual(products.map((product) => ({ slug: product.slug })));
  });

  it("generates Persian metadata for a known product", async () => {
    const metadata = await generateMetadata({ params: Promise.resolve({ slug: "sahand-black" }) });
    expect(metadata.title).toBe("سهند مشکی | ناوا");
    expect(metadata.description).toContain("فریمی");
  });

  it("returns not-found behavior for an unknown slug", async () => {
    await expect(ProductPage({ params: Promise.resolve({ slug: "unknown-product" }) })).rejects.toThrow("NEXT_NOT_FOUND");
  });
});
