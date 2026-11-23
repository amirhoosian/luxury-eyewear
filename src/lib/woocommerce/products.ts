import "server-only";
import { storeApiRequest } from "./storeApi";
import { mapStoreProduct, type WooStoreProduct } from "./mappers";
import { isSunglassesCategory } from "./categories";
import type { CatalogFacets, CatalogFilters, CatalogPage, Product, ProductSortKey } from "@/types";

/**
 * WooCommerce Store API catalog service.
 * Mirrors the shape of src/services/catalog.ts (Directus) so callers are
 * backend-agnostic. Only published/in-stock-catalog products are returned.
 * Sunglasses-only: optical/prescription categories are filtered out.
 */

const wooSort: Record<ProductSortKey, string> = {
  newest: "date",
  "price-asc": "price",
  "price-desc": "price",
  featured: "popularity",
  popularity: "popularity",
};

const PER_PAGE_MAX = 48;

let currencyMinorUnitCache: number | null = null;

/** Reset the cached Store API minor unit (test helper). */
export function resetWooCurrencyMinorUnitCache(): void {
  currencyMinorUnitCache = null;
}

/**
 * WooCommerce Store API price filters are expressed in the currency's smallest
 * unit (e.g. 100000 for 1,000 Toman when the currency has 2 decimals). Fetch
 * a product once to learn `currency_minor_unit`; if the store is empty the
 * fallback of 0 cannot change any result.
 */
async function getCurrencyMinorUnit(): Promise<number> {
  if (currencyMinorUnitCache !== null) return currencyMinorUnitCache;
  const { data } = await storeApiRequest<WooStoreProduct[]>("/products", {
    query: { per_page: 1 },
    revalidate: 300,
  }).catch(() => ({ data: [] as WooStoreProduct[] }));
  const raw = data[0]?.prices?.currency_minor_unit;
  const unit = typeof raw === "number" && Number.isInteger(raw) && raw >= 0 && raw <= 4 ? raw : 0;
  currencyMinorUnitCache = unit;
  return unit;
}

function buildQuery(filters: CatalogFilters, minorUnit: number): Record<string, string | number | boolean> {
  const perPage = Math.min(Math.max(filters.perPage ?? 12, 1), PER_PAGE_MAX);
  const page = Math.max(filters.page ?? 1, 1);
  const sort = filters.sort ?? "featured";
  const query: Record<string, string | number | boolean> = {
    per_page: perPage,
    page,
    orderby: wooSort[sort],
    order: sort === "price-asc" ? "asc" : "desc",
  };
  if (filters.category) query.category = filters.category;
  if (filters.brand) query.brand = filters.brand;
  if (filters.query?.trim()) query.search = filters.query.trim();
  if (typeof filters.minPrice === "number" && Number.isFinite(filters.minPrice)) {
    const factor = 10 ** minorUnit;
    query.min_price = String(Math.max(0, Math.floor(filters.minPrice * factor)));
  }
  if (typeof filters.maxPrice === "number" && Number.isFinite(filters.maxPrice)) {
    const factor = 10 ** minorUnit;
    query.max_price = String(Math.max(0, Math.floor(filters.maxPrice * factor)));
  }
  if (filters.sale) query.on_sale = true;
  if (filters.inStock) query.stock_status = "instock";
  return query;
}

export async function listWooProducts(filters: CatalogFilters = {}): Promise<CatalogPage> {
  const hasPriceFilter =
    (typeof filters.minPrice === "number" && Number.isFinite(filters.minPrice)) ||
    (typeof filters.maxPrice === "number" && Number.isFinite(filters.maxPrice));
  const minorUnit = hasPriceFilter ? await getCurrencyMinorUnit() : 0;
  const query = buildQuery(filters, minorUnit);
  const perPage = Number(query.per_page);
  const page = Number(query.page);

  const { data, totalPages, totalItems } = await storeApiRequest<WooStoreProduct[]>("/products", {
    query,
    revalidate: 60,
  });

  // Sunglasses-only: drop products whose only category is a non-sunglass one.
  const filtered = data.filter((row) => (row.categories ?? []).every(isSunglassesCategory));
  const products = filtered.map(mapStoreProduct);
  const total = totalItems ?? filtered.length;
  return {
    products,
    total,
    page,
    perPage,
    totalPages: totalPages ?? Math.max(Math.ceil(total / perPage), 1),
  };
}

export async function getWooProductBySlug(slug: string): Promise<Product | undefined> {
  const { data } = await storeApiRequest<WooStoreProduct[]>("/products", {
    query: { slug, per_page: 1 },
    revalidate: 60,
  });
  const row = data[0];
  return row ? mapStoreProduct(row) : undefined;
}

export async function getWooRelatedProducts(product: Product, limit = 4): Promise<Product[]> {
  if (!product.category || product.category === "other") return [];
  const { data } = await storeApiRequest<WooStoreProduct[]>("/products", {
    query: { category: product.category, per_page: limit, exclude: String(product.id) },
    revalidate: 60,
  });
  return data.map(mapStoreProduct);
}

export async function getWooFeaturedProducts(limit = 4): Promise<Product[]> {
  const { data } = await storeApiRequest<WooStoreProduct[]>("/products", {
    query: { per_page: limit, on_sale: false, orderby: "popularity" },
    revalidate: 60,
  });
  return data.map(mapStoreProduct);
}

export async function getWooCatalogFacets(): Promise<CatalogFacets> {
  const [categoriesRes, brandsRes] = await Promise.all([
    storeApiRequest<WooStoreProduct["categories"]>("/products/categories", {
      query: { per_page: 50, hide_empty: true },
      revalidate: 300,
    }).catch(() => ({ data: [] as WooStoreProduct["categories"] })),
    storeApiRequest<WooStoreProduct["brands"]>("/products/brands", {
      query: { per_page: 50, hide_empty: true },
      revalidate: 300,
    }).catch(() => ({ data: [] as WooStoreProduct["brands"] })),
  ]);

  const categories = (categoriesRes.data ?? [])
    .filter(isSunglassesCategory)
    .map((term) => ({ slug: term.slug, name: term.name, count: term.count ?? 0 }))
    .filter((facet) => facet.count > 0);
  const brands = (brandsRes.data ?? [])
    .map((term) => ({ slug: term.slug, name: term.name, count: term.count ?? 0 }))
    .filter((facet) => facet.count > 0);

  return { categories, brands };
}