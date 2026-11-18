import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import ProductDetails from "@/components/ProductDetails";
import RelatedProducts from "@/components/RelatedProducts";
import { getProductBySlug, getRelatedProducts } from "@/services/catalog";
import type { Product } from "@/types";

type ProductPageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug).catch(() => undefined);
  if (!product) return { title: "محصول پیدا نشد | ONYX SHOP" };
  return { title: `${product.name} | ONYX SHOP`, description: product.description };
}

export async function ProductContent({ params }: ProductPageProps) {
  const { slug } = await params;
  const product = await getProductBySlug(slug).catch(() => undefined);
  if (!product) notFound();
  const related = await getRelatedProducts(product).catch((error: Error): Product[] => {
    if (process.env.NODE_ENV !== "production") console.error("Related products failed.", error.message);
    return [];
  });
  return (
    <>
      <ProductDetails product={product} />
      {related.length > 0 && <RelatedProducts products={related} />}
    </>
  );
}

export default function ProductPage({ params }: ProductPageProps) {
  return (
    <Suspense fallback={<main className="product-page shell"><p className="form-message" role="status">در حال خواندن محصول…</p></main>}>
      <ProductContent params={params} />
    </Suspense>
  );
}
