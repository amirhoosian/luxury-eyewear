import Link from "next/link";
import ProductCard from "@/components/ProductCard";
import { catalogSortLabels } from "@/services/catalog";
import { toPersianDigits } from "@/utils/format";
import type { CatalogFacets, CatalogPage, ProductSortKey } from "@/types";

type ProductCatalogViewProps = {
  catalog: CatalogPage;
  facets: CatalogFacets;
  filters: { query: string; category: string; brand: string; sort: ProductSortKey };
  error?: string;
};

function filterHref(current: ProductCatalogViewProps["filters"], patch: Partial<ProductCatalogViewProps["filters"]>): string {
  const next = { ...current, ...patch };
  const params = new URLSearchParams();
  if (next.query.trim()) params.set("q", next.query.trim());
  if (next.category) params.set("category", next.category);
  if (next.brand) params.set("brand", next.brand);
  if (next.sort !== "featured") params.set("sort", next.sort);
  const query = params.toString();
  return `/products${query ? `?${query}` : ""}`;
}

export default function ProductCatalogView({ catalog, facets, filters, error }: ProductCatalogViewProps) {
  const isFiltered = Boolean(filters.query || filters.category || filters.brand || filters.sort !== "featured");

  return (
    <div className="catalog shell">
      <header className="page-heading">
        <span className="eyebrow">فروشگاه ONYX SHOP</span>
        <h1>کلکسیون <em>کامل</em></h1>
        <p>همه فریم‌های آفتابی، طبی و نسخه‌های محدود در یک نگاه.</p>
      </header>

      <form className="catalog-toolbar" action="/products" method="get" role="search">
        {filters.category && <input type="hidden" name="category" value={filters.category} />}
        {filters.brand && <input type="hidden" name="brand" value={filters.brand} />}
        {filters.sort !== "featured" && <input type="hidden" name="sort" value={filters.sort} />}
        <input
          className="catalog-search"
          type="search"
          name="q"
          defaultValue={filters.query}
          placeholder="جستجو در فریم‌ها…"
          aria-label="جستجو در فریم‌ها"
        />
        <label className="sort-control">
          <span className="sr-only">ترتیب نمایش</span>
          <select name="sort" defaultValue={filters.sort}>
            {Object.entries(catalogSortLabels).map(([key, label]) => (
              <option value={key} key={key}>{label}</option>
            ))}
          </select>
        </label>
        <button className="button button-outline" type="submit">اعمال</button>
      </form>

      <div className="filter-chip-rows">
        <div className="filter-chip-row" role="group" aria-label="دسته‌بندی">
          <Link className={`filter-chip ${!filters.category ? "is-active" : ""}`} href={filterHref(filters, { category: undefined })}>همه</Link>
          {facets.categories.map((facet) => (
            <Link
              className={`filter-chip ${filters.category === facet.slug ? "is-active" : ""}`}
              href={filterHref(filters, { category: facet.slug })}
              key={facet.slug}
            >
              {facet.name} <small>{toPersianDigits(facet.count)}</small>
            </Link>
          ))}
        </div>
        <div className="filter-chip-row" role="group" aria-label="برند">
          <Link className={`filter-chip ${!filters.brand ? "is-active" : ""}`} href={filterHref(filters, { brand: undefined })}>همه برندها</Link>
          {facets.brands.map((facet) => (
            <Link
              className={`filter-chip ${filters.brand === facet.slug ? "is-active" : ""}`}
              href={filterHref(filters, { brand: facet.slug })}
              key={facet.slug}
            >
              {facet.name} <small>{toPersianDigits(facet.count)}</small>
            </Link>
          ))}
        </div>
      </div>

      {error && (
        <div className="empty-state" role="alert">
          <strong>خواندن محصولات ممکن نشد.</strong>
          <p>{error}</p>
          <Link className="button button-light" href="/products">تلاش دوباره</Link>
        </div>
      )}

      {!error && (
        <section className="catalog-results" aria-live="polite">
          <div className="results-meta">
            <span>{toPersianDigits(catalog.total)} فریم</span>
            {isFiltered && <Link className="text-link" href="/products">حذف فیلترها</Link>}
          </div>
          {catalog.products.length > 0 ? (
            <div className="product-grid">
              {catalog.products.map((product) => <ProductCard key={product.id} product={product} />)}
            </div>
          ) : (
            <div className="empty-state">
              <strong>فریمی یافت نشد.</strong>
              <p>عبارت دیگری را جستجو کنید یا فیلترها را تغییر دهید.</p>
            </div>
          )}
          {catalog.totalPages > 1 && (
            <nav className="pagination" aria-label="صفحه‌بندی">
              {Array.from({ length: catalog.totalPages }, (_, index) => index + 1).map((pageNumber) => (
                <Link
                  key={pageNumber}
                  className={`page-link ${pageNumber === catalog.page ? "is-active" : ""}`}
                  href={`${filterHref(filters, {})}${filterHref(filters, {}).includes("?") ? "&" : "?"}page=${pageNumber}`}
                  aria-current={pageNumber === catalog.page ? "page" : undefined}
                >
                  {toPersianDigits(pageNumber)}
                </Link>
              ))}
            </nav>
          )}
        </section>
      )}
    </div>
  );
}
