import Link from "next/link";
import ProductCard from "@/components/ProductCard";
import { catalogSortLabels } from "@/services/catalog";
import { toPersianDigits } from "@/utils/format";
import type { CatalogFacets, CatalogPage, CatalogViewFilters } from "@/types";

export type CatalogIntro = {
  eyebrow: string;
  title: string;
  accent: string;
  description: string;
  cta?: { href: string; label: string };
};

type ProductCatalogViewProps = {
  catalog: CatalogPage;
  facets: CatalogFacets;
  filters: CatalogViewFilters;
  basePath?: string;
  error?: string;
  intro?: CatalogIntro;
};

const defaultIntro: CatalogIntro = {
  eyebrow: "فروشگاه ONYX SHOP",
  title: "کلکسیون",
  accent: "کامل",
  description: "همه فریم‌های آفتابی و نسخه‌های محدود در یک نگاه.",
};

function filterHref(
  basePath: string,
  current: CatalogViewFilters,
  patch: Partial<CatalogViewFilters>,
): string {
  const next = { ...current, ...patch };
  const params = new URLSearchParams();
  if (next.query.trim()) params.set("q", next.query.trim());
  if (next.category) params.set("category", next.category);
  if (next.brand) params.set("brand", next.brand);
  if (next.sort !== "featured") params.set("sort", next.sort);
  if (typeof next.minPrice === "number" && Number.isFinite(next.minPrice)) {
    params.set("min", String(Math.floor(next.minPrice)));
  }
  if (typeof next.maxPrice === "number" && Number.isFinite(next.maxPrice)) {
    params.set("max", String(Math.floor(next.maxPrice)));
  }
  if (next.sale) params.set("sale", "1");
  if (next.inStock) params.set("stock", "instock");
  const query = params.toString();
  return `${basePath}${query ? `?${query}` : ""}`;
}

export default function ProductCatalogView({
  catalog,
  facets,
  filters,
  basePath = "/products",
  error,
  intro,
}: ProductCatalogViewProps) {
  const heading = intro ?? defaultIntro;
  const isFiltered = Boolean(
    filters.query ||
      filters.category ||
      filters.brand ||
      filters.minPrice !== undefined ||
      filters.maxPrice !== undefined ||
      filters.sale ||
      filters.inStock ||
      filters.sort !== "featured",
  );

  const activeChips: { label: string; patch: Partial<CatalogViewFilters> }[] = [];
  if (filters.query) activeChips.push({ label: `جستجو: ${filters.query}`, patch: { query: "" } });
  if (filters.category) {
    activeChips.push({
      label: facets.categories.find((facet) => facet.slug === filters.category)?.name ?? filters.category,
      patch: { category: "" },
    });
  }
  if (filters.brand) {
    activeChips.push({
      label: facets.brands.find((facet) => facet.slug === filters.brand)?.name ?? filters.brand,
      patch: { brand: "" },
    });
  }
  if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
    const label =
      filters.minPrice !== undefined && filters.maxPrice !== undefined
        ? `قیمت: ${toPersianDigits(filters.minPrice)} تا ${toPersianDigits(filters.maxPrice)}`
        : filters.minPrice !== undefined
          ? `از ${toPersianDigits(filters.minPrice)}`
          : `تا ${toPersianDigits(filters.maxPrice ?? 0)}`;
    activeChips.push({ label, patch: { minPrice: undefined, maxPrice: undefined } });
  }
  if (filters.sale) activeChips.push({ label: "تخفیف‌دار", patch: { sale: false } });
  if (filters.inStock) activeChips.push({ label: "موجود", patch: { inStock: false } });

  const pageHref = (pageNumber: number) => {
    const base = filterHref(basePath, filters, {});
    return `${base}${base.includes("?") ? "&" : "?"}page=${pageNumber}`;
  };

  return (
    <div className="catalog shell">
      <header className={`page-heading${intro ? " catalog-editorial" : ""}`}>
        <div className="catalog-editorial-copy">
          <span className="eyebrow">{heading.eyebrow}</span>
          <h1>
            {heading.title} <em>{heading.accent}</em>
          </h1>
          <p>{heading.description}</p>
        </div>
        {heading.cta && (
          <Link className="button button-outline" href={heading.cta.href}>
            {heading.cta.label}
          </Link>
        )}
      </header>

      <form className="catalog-toolbar" action={basePath} method="get" role="search">
        {filters.category && <input type="hidden" name="category" value={filters.category} />}
        {filters.brand && <input type="hidden" name="brand" value={filters.brand} />}
        {filters.sale && <input type="hidden" name="sale" value="1" />}
        {filters.inStock && <input type="hidden" name="stock" value="instock" />}
        <input
          className="catalog-search"
          type="search"
          name="q"
          defaultValue={filters.query}
          placeholder="جستجو در فریم‌ها…"
          aria-label="جستجو در فریم‌ها"
        />
        <label className="price-filter">
          <span className="sr-only">بازه قیمت</span>
          <input
            type="number"
            name="min"
            min={0}
            inputMode="numeric"
            defaultValue={filters.minPrice ?? ""}
            placeholder="از قیمت"
            aria-label="حداقل قیمت"
          />
          <span aria-hidden="true">—</span>
          <input
            type="number"
            name="max"
            min={0}
            inputMode="numeric"
            defaultValue={filters.maxPrice ?? ""}
            placeholder="تا قیمت"
            aria-label="حداکثر قیمت"
          />
        </label>
        <label className="sort-control">
          <span className="sr-only">ترتیب نمایش</span>
          <select name="sort" defaultValue={filters.sort}>
            {Object.entries(catalogSortLabels).map(([key, label]) => (
              <option value={key} key={key}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <button className="button button-outline" type="submit">
          اعمال
        </button>
      </form>

      <div className="filter-chip-rows">
        <div className="filter-chip-row" role="group" aria-label="دسته‌بندی">
          <Link className={`filter-chip ${!filters.category ? "is-active" : ""}`} href={filterHref(basePath, filters, { category: "" })}>
            همه
          </Link>
          {facets.categories.map((facet) => (
            <Link
              className={`filter-chip ${filters.category === facet.slug ? "is-active" : ""}`}
              href={filterHref(basePath, filters, { category: facet.slug })}
              key={facet.slug}
            >
              {facet.name} <small>{toPersianDigits(facet.count)}</small>
            </Link>
          ))}
        </div>
        <div className="filter-chip-row" role="group" aria-label="برند">
          <Link className={`filter-chip ${!filters.brand ? "is-active" : ""}`} href={filterHref(basePath, filters, { brand: "" })}>
            همه برندها
          </Link>
          {facets.brands.map((facet) => (
            <Link
              className={`filter-chip ${filters.brand === facet.slug ? "is-active" : ""}`}
              href={filterHref(basePath, filters, { brand: facet.slug })}
              key={facet.slug}
            >
              {facet.name} <small>{toPersianDigits(facet.count)}</small>
            </Link>
          ))}
        </div>
        <div className="filter-chip-row" role="group" aria-label="وضعیت">
          <Link
            className={`filter-chip ${filters.sale ? "is-active" : ""}`}
            href={filterHref(basePath, filters, { sale: !filters.sale })}
          >
            فقط تخفیف‌دار
          </Link>
          <Link
            className={`filter-chip ${filters.inStock ? "is-active" : ""}`}
            href={filterHref(basePath, filters, { inStock: !filters.inStock })}
          >
            فقط موجود
          </Link>
        </div>
      </div>

      {activeChips.length > 0 && (
        <div className="active-filters" aria-label="فیلترهای فعال">
          {activeChips.map((chip) => (
            <Link className="active-chip" href={filterHref(basePath, filters, chip.patch)} key={chip.label}>
              {chip.label}
              <span aria-hidden="true">×</span>
            </Link>
          ))}
          <Link className="text-link" href={basePath}>
            حذف همه
          </Link>
        </div>
      )}

      {error && (
        <div className="empty-state" role="alert">
          <strong>خواندن محصولات ممکن نشد.</strong>
          <p>{error}</p>
          <Link className="button button-light" href={basePath}>
            تلاش دوباره
          </Link>
        </div>
      )}

      {!error && (
        <section className="catalog-results" aria-live="polite">
          <div className="results-meta">
            <span>{toPersianDigits(catalog.total)} فریم</span>
            {isFiltered && (
              <Link className="text-link" href={basePath}>
                حذف فیلترها
              </Link>
            )}
          </div>
          {catalog.products.length > 0 ? (
            <div className="product-grid">
              {catalog.products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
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
                  href={pageHref(pageNumber)}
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