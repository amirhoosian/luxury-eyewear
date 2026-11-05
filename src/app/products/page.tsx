import type { Metadata } from "next";
import { Suspense } from "react";
import ProductCatalog from "@/components/catalog/ProductCatalog";

export const metadata: Metadata = {
  title: "فروشگاه | ناوا",
  description: "کلکسیون کامل فریم‌های آفتابی، طبی و محدود ناوا با جستجو و فیلتر دسته‌بندی و برند.",
};

export default function ProductsPage() {
  return (
    <main className="products-page">
      <Suspense fallback={<div className="shell catalog"><p className="form-message" role="status">در حال بارگذاری فروشگاه…</p></div>}>
        <ProductCatalog />
      </Suspense>
    </main>
  );
}
