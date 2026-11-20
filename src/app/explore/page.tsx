import type { Metadata } from "next";
import { Suspense } from "react";
import CatalogData from "@/components/catalog/CatalogData";

export const metadata: Metadata = {
  title: "کشف کلکسیون | ONYX SHOP",
  description:
    "کلکسیون کامل عینک‌های آفتابی ONYX SHOP؛ فیلتر برند، دسته‌بندی، بازه قیمت و مرتب‌سازی.",
};

type ExplorePageProps = {
  searchParams: Promise<{
    q?: string;
    category?: string;
    brand?: string;
    sort?: string;
    page?: string;
    sale?: string;
    stock?: string;
    min?: string;
    max?: string;
  }>;
};

/**
 * Explore / product discovery. Reuses the shared server catalog loader so the
 * filters, sorting, search and pagination stay consistent with /products.
 */
export default function ExplorePage({ searchParams }: ExplorePageProps) {
  return (
    <main className="products-page">
      <Suspense
        fallback={
          <div className="shell catalog">
            <p className="form-message" role="status">
              در حال خواندن کلکسیون…
            </p>
          </div>
        }
      >
        <CatalogData searchParams={searchParams} basePath="/explore" />
      </Suspense>
    </main>
  );
}