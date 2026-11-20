import type { Metadata } from "next";
import { Suspense } from "react";
import CatalogData from "@/components/catalog/CatalogData";

export const metadata: Metadata = {
  title: "فروشگاه | ONYX SHOP",
  description: "کلکسیون کامل عینک‌های آفتابی ONYX SHOP با جستجو و فیلتر دسته‌بندی و برند.",
};

type ProductsPageProps = {
  searchParams: Promise<{
    q?: string;
    category?: string;
    brand?: string;
    sort?: string;
    page?: string;
    min?: string;
    max?: string;
    sale?: string;
    stock?: string;
  }>;
};

export default function ProductsPage({ searchParams }: ProductsPageProps) {
  return (
    <main className="products-page">
      <Suspense fallback={<div className="shell catalog"><p className="form-message" role="status">در حال خواندن فروشگاه…</p></div>}>
        <CatalogData searchParams={searchParams} basePath="/products" />
      </Suspense>
    </main>
  );
}
