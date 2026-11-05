import ProductCatalogView from "@/components/catalog/ProductCatalogView";
import { getCatalogFacets, listProducts } from "@/services/catalog";
import type { ProductSortKey } from "@/types";

const validSorts: ProductSortKey[] = ["newest", "price-asc", "price-desc", "featured"];

type CatalogDataProps = {
  searchParams: Promise<{ q?: string; category?: string; brand?: string; sort?: string; page?: string }>;
};

/** بخش داینامیک فروشگاه: جستجو، فیلتر، مرتب‌سازی و صفحه‌بندی سمت سرور. */
export default async function CatalogData({ searchParams }: CatalogDataProps) {
  const params = await searchParams;
  const sort = validSorts.includes(params.sort as ProductSortKey) ? (params.sort as ProductSortKey) : "featured";
  const page = Math.max(Number(params.page) || 1, 1);
  const filters = { query: params.q ?? "", category: params.category ?? "", brand: params.brand ?? "", sort };

  const [catalog, facets] = await Promise.all([
    listProducts({ ...filters, page }).catch((error: Error) => error),
    getCatalogFacets().catch((error: Error) => error),
  ]);

  const catalogError = catalog instanceof Error ? "سرویس فروشگاه در دسترس نیست؛ لطفاً بعداً دوباره تلاش کنید." : undefined;

  return (
    <ProductCatalogView
      catalog={catalog instanceof Error ? { products: [], total: 0, page: 1, perPage: 12, totalPages: 1 } : catalog}
      facets={facets instanceof Error ? { categories: [], brands: [] } : facets}
      filters={filters}
      error={catalogError}
    />
  );
}
