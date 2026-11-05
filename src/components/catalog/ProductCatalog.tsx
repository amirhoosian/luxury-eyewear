"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import ProductCard from "@/components/ProductCard";
import { catalogSortLabels, getBestsellingProducts, getCatalogFacets, getFeaturedProducts, listProducts } from "@/services/catalog";
import { toPersianDigits } from "@/utils/format";
import type { ProductCategory, ProductSortKey } from "@/types";
import { ArrowUpRight } from "@phosphor-icons/react";

type ActiveFilters = {
  query: string;
  category: ProductCategory | "all";
  brand: string | "all";
  sort: ProductSortKey;
};

const defaultFilters: ActiveFilters = { query: "", category: "all", brand: "all", sort: "featured" };

function ProductStrip({ title, products }: { title: string; products: ReturnType<typeof getFeaturedProducts> }) {
  if (products.length === 0) return null;
  return (
    <section className="catalog-strip">
      <div className="strip-heading"><span className="eyebrow">{title}</span></div>
      <div className="catalog-strip-row">
        {products.map((product) => <ProductCard key={product.id} product={product} />)}
      </div>
    </section>
  );
}

export default function ProductCatalog() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryParam = searchParams.get("q") ?? "";
  const [lastQueryParam, setLastQueryParam] = useState(queryParam);
  const [filters, setFilters] = useState<ActiveFilters>({ ...defaultFilters, query: queryParam });
  const facets = useMemo(() => getCatalogFacets(), []);

  // React-recommended render-time adjustment when the URL query changes externally.
  if (lastQueryParam !== queryParam) {
    setLastQueryParam(queryParam);
    setFilters((current) => ({ ...current, query: queryParam }));
  }

  const isFiltered = filters.query !== "" || filters.category !== "all" || filters.brand !== "all" || filters.sort !== "featured";

  const updateQuery = (query: string) => {
    setFilters((current) => ({ ...current, query }));
    router.replace(query ? `/products?q=${encodeURIComponent(query)}` : "/products", { scroll: false });
  };

  const results = useMemo(
    () => listProducts({ query: filters.query, category: filters.category, brand: filters.brand, sort: filters.sort }),
    [filters],
  );

  return (
    <div className="catalog shell">
      <header className="page-heading">
        <span className="eyebrow">فروشگاه ناوا</span>
        <h1>کلکسیون <em>کامل</em></h1>
        <p>همه فریم‌های آفتابی، طبی و نسخه‌های محدود در یک نگاه.</p>
      </header>

      <div className="catalog-toolbar">
        <input
          className="catalog-search"
          type="search"
          value={filters.query}
          onChange={(event) => updateQuery(event.target.value)}
          placeholder="جستجو در فریم‌ها…"
          aria-label="جستجو در فریم‌ها"
        />
        <label className="sort-control">
          <span className="sr-only">ترتیب نمایش</span>
          <select value={filters.sort} onChange={(event) => setFilters((current) => ({ ...current, sort: event.target.value as ProductSortKey }))}>
            {Object.entries(catalogSortLabels).map(([key, label]) => (
              <option value={key} key={key}>{label}</option>
            ))}
          </select>
        </label>
      </div>

      <div className="filter-chip-rows">
        <div className="filter-chip-row" role="group" aria-label="دسته‌بندی">
          <button className={`filter-chip ${filters.category === "all" ? "is-active" : ""}`} type="button" onClick={() => setFilters((c) => ({ ...c, category: "all" }))}>همه</button>
          {facets.categories.map((facet) => (
            <button
              className={`filter-chip ${filters.category === facet.key ? "is-active" : ""}`}
              type="button"
              key={facet.key}
              onClick={() => setFilters((c) => ({ ...c, category: facet.key }))}
            >
              {facet.label} <small>{toPersianDigits(facet.count)}</small>
            </button>
          ))}
        </div>
        <div className="filter-chip-row" role="group" aria-label="برند">
          <button className={`filter-chip ${filters.brand === "all" ? "is-active" : ""}`} type="button" onClick={() => setFilters((c) => ({ ...c, brand: "all" }))}>همه برندها</button>
          {facets.brands.map((facet) => (
            <button
              className={`filter-chip ${filters.brand === facet.name ? "is-active" : ""}`}
              type="button"
              key={facet.name}
              onClick={() => setFilters((c) => ({ ...c, brand: facet.name }))}
            >
              {facet.name} <small>{toPersianDigits(facet.count)}</small>
            </button>
          ))}
        </div>
      </div>

      {!isFiltered && (
        <>
          <ProductStrip title="منتخب ناوا" products={getFeaturedProducts()} />
          <ProductStrip title="پرفروش‌ترین‌ها" products={getBestsellingProducts()} />
        </>
      )}

      <section className="catalog-results" aria-live="polite">
        <div className="results-meta">
          <span>{toPersianDigits(results.length)} فریم</span>
          {isFiltered && (
            <button className="text-link" type="button" onClick={() => { setFilters(defaultFilters); router.replace("/products", { scroll: false }); }}>
              حذف فیلترها <ArrowUpRight size={15} weight="regular" aria-hidden="true" />
            </button>
          )}
        </div>
        {results.length > 0 ? (
          <div className="product-grid">{results.map((product) => <ProductCard key={product.id} product={product} />)}</div>
        ) : (
          <div className="empty-state">
            <strong>فریمی یافت نشد.</strong>
            <p>عبارت دیگری را جستجو کنید یا فیلترها را تغییر دهید.</p>
          </div>
        )}
      </section>
    </div>
  );
}
