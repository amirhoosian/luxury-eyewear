import ProductCatalogView, { type CatalogIntro } from "@/components/catalog/ProductCatalogView";
import { getCatalogFacets, listProducts } from "@/services/catalog";
import type { CatalogViewFilters, ProductSortKey } from "@/types";

const validSorts: ProductSortKey[] = ["newest", "price-asc", "price-desc", "featured", "popularity"];

type CatalogDataProps = {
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
  /** Base path for filter/pagination links (`/products` or `/explore`). */
  basePath?: string;
  /** Optional editorial page intro (used by /explore to differentiate it). */
  intro?: CatalogIntro;
};

/** Server-side catalog loader: search, filters, sorting and pagination. */
export default async function CatalogData({ searchParams, basePath = "/products", intro }: CatalogDataProps) {
  const params = await searchParams;
  const sort = validSorts.includes(params.sort as ProductSortKey)
    ? (params.sort as ProductSortKey)
    : "featured";
  const page = Math.max(Number(params.page) || 1, 1);

  const rawMin = params.min !== undefined && params.min !== "" ? Number(params.min) : undefined;
  const rawMax = params.max !== undefined && params.max !== "" ? Number(params.max) : undefined;
  const minPrice = rawMin !== undefined && Number.isFinite(rawMin) ? Math.max(0, rawMin) : undefined;
  const maxPrice = rawMax !== undefined && Number.isFinite(rawMax) ? Math.max(0, rawMax) : undefined;

  const filters: CatalogViewFilters = {
    query: params.q ?? "",
    category: params.category ?? "",
    brand: params.brand ?? "",
    sort,
    minPrice,
    maxPrice,
    sale: params.sale === "1" || params.sale === "true",
    inStock: params.stock === "instock" || params.stock === "1",
  };

  const [catalog, facets] = await Promise.all([
    listProducts({ ...filters, page }).catch((error: Error) => error),
    getCatalogFacets().catch((error: Error) => error),
  ]);

  const catalogError =
    catalog instanceof Error
      ? "سرویس فروشگاه در دسترس نیست؛ لطفاً بعداً دوباره تلاش کنید."
      : undefined;

  return (
    <ProductCatalogView
      catalog={
        catalog instanceof Error
          ? { products: [], total: 0, page: 1, perPage: 12, totalPages: 1 }
          : catalog
      }
      facets={facets instanceof Error ? { categories: [], brands: [] } : facets}
      filters={filters}
      basePath={basePath}
      intro={intro}
      error={catalogError}
    />
  );
}