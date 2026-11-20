import "server-only";
import { mapProduct } from "@/lib/directus/mappers";
import { DIRECTUS_URL, DirectusError, directusRequest } from "@/lib/directus/server";
import { isWooCommerce } from "@/lib/woocommerce/env";
import {
  getWooCatalogFacets,
  getWooFeaturedProducts,
  getWooProductBySlug,
  getWooRelatedProducts,
  listWooProducts,
} from "@/lib/woocommerce/products";
import type { DirectusListResponse, DirectusProduct, DirectusTaxonomy } from "@/lib/directus/types";
import type { CatalogFacets, CatalogFilters, CatalogPage, Product, ProductSortKey } from "@/types";

/**
 * سرویس کاتالوگ متصل به Directus.
 * همه درخواست‌ها سمت سرور و فقط روی محتوای «published» انجام می‌شود؛
 * در صورت خطای سرویس، داده جعلی برنمی‌گردد و خطا بالا فرستاده می‌شود.
 */

const sortParams: Record<ProductSortKey, string> = {
  newest: "-date_created",
  "price-asc": "price",
  "price-desc": "-price",
  featured: "-is_featured,-date_created",
  popularity: "-is_featured,-date_created",
};

export const catalogSortLabels: Record<ProductSortKey, string> = {
  newest: "جدیدترین",
  "price-asc": "ارزان‌ترین",
  "price-desc": "گران‌ترین",
  featured: "منتخب",
  popularity: "پرفروش‌ترین",
};

const productFields = [
  "id", "slug", "name_fa", "name_en", "description_fa", "sku", "price", "sale_price",
  "stock_quantity", "availability", "is_featured", "status", "date_created",
  "brand_id.id", "brand_id.slug", "brand_id.name_fa", "brand_id.name_en",
  "category_id.id", "category_id.slug", "category_id.name_fa", "category_id.name_en",
  "images.sort", "images.image", "images.alt_text_fa",
  "variants.id", "variants.name_fa", "variants.name_en", "variants.price", "variants.sale_price",
  "variants.stock_quantity", "variants.attributes",
].join(",");

function buildFilter(filters: CatalogFilters): URLSearchParams {
  const params = new URLSearchParams();
  params.set("filter[status][_eq]", "published");
  if (filters.category) params.set("filter[category_id][slug][_eq]", filters.category);
  if (filters.brand) params.set("filter[brand_id][slug][_eq]", filters.brand);
  if (filters.query?.trim()) params.set("search", filters.query.trim());
  return params;
}

export async function listProducts(filters: CatalogFilters = {}): Promise<CatalogPage> {
  if (isWooCommerce()) return listWooProducts(filters);
  const perPage = Math.min(Math.max(filters.perPage ?? 12, 1), 48);
  const page = Math.max(filters.page ?? 1, 1);
  const params = buildFilter(filters);
  params.set("fields", productFields);
  params.set("sort", sortParams[filters.sort ?? "featured"]);
  params.set("limit", String(perPage));
  params.set("page", String(page));
  params.set("meta", "filter_count");

  const response = await directusRequest<DirectusListResponse<DirectusProduct>>(`/items/products?${params.toString()}`);
  const total = response.meta?.filter_count ?? response.data.length;
  return {
    products: response.data.map((row) => mapProduct(row, DIRECTUS_URL)),
    total,
    page,
    perPage,
    totalPages: Math.max(Math.ceil(total / perPage), 1),
  };
}

export async function getProductBySlug(slug: string): Promise<Product | undefined> {
  if (isWooCommerce()) return getWooProductBySlug(slug);
  const params = new URLSearchParams({
    "filter[slug][_eq]": slug,
    "filter[status][_eq]": "published",
    fields: productFields,
    limit: "1",
  });
  const response = await directusRequest<DirectusListResponse<DirectusProduct>>(`/items/products?${params.toString()}`);
  const row = response.data[0];
  return row ? mapProduct(row, DIRECTUS_URL) : undefined;
}

export async function getRelatedProducts(product: Product, limit = 4): Promise<Product[]> {
  if (isWooCommerce()) return getWooRelatedProducts(product, limit);
  if (!product.category) return [];
  const params = new URLSearchParams({
    "filter[status][_eq]": "published",
    "filter[category_id][slug][_eq]": product.category,
    "filter[slug][_neq]": product.slug,
    fields: productFields,
    sort: "-is_featured,-date_created",
    limit: String(limit),
  });
  const response = await directusRequest<DirectusListResponse<DirectusProduct>>(`/items/products?${params.toString()}`);
  return response.data.map((row) => mapProduct(row, DIRECTUS_URL));
}

export async function getFeaturedProducts(limit = 4): Promise<Product[]> {
  if (isWooCommerce()) return getWooFeaturedProducts(limit);
  const params = new URLSearchParams({
    "filter[status][_eq]": "published",
    "filter[is_featured][_eq]": "true",
    fields: productFields,
    sort: "-date_created",
    limit: String(limit),
  });
  const response = await directusRequest<DirectusListResponse<DirectusProduct>>(`/items/products?${params.toString()}`);
  return response.data.map((row) => mapProduct(row, DIRECTUS_URL));
}

/**
 * پرفروش‌ترین‌ها: بک‌اند فعلی آمار فروش عمومی ندارد؛ تا اضافه شدن نقطه پایانی فروش،
 * منتخب‌ها و جدیدترین‌ها به‌عنوان پیشنهاد فروشگاه نمایش داده می‌شود.
 */
export async function getBestsellingProducts(limit = 4): Promise<Product[]> {
  const params = new URLSearchParams({
    "filter[status][_eq]": "published",
    fields: productFields,
    sort: "-is_featured,-date_created",
    limit: String(limit),
  });
  const response = await directusRequest<DirectusListResponse<DirectusProduct>>(`/items/products?${params.toString()}`);
  return response.data.map((row) => mapProduct(row, DIRECTUS_URL));
}

export async function getCatalogFacets(): Promise<CatalogFacets> {
  if (isWooCommerce()) return getWooCatalogFacets();
  const [categories, brands, counts] = await Promise.all([
    directusRequest<DirectusListResponse<DirectusTaxonomy>>(
      `/items/categories?filter[status][_eq]=published&fields=id,slug,name_fa&sort=sort&limit=50`,
    ),
    directusRequest<DirectusListResponse<DirectusTaxonomy>>(
      `/items/brands?filter[status][_eq]=published&fields=id,slug,name_fa&sort=name_fa&limit=50`,
    ),
    directusRequest<DirectusListResponse<{ id: number; category_id: { slug: string } | null; brand_id: { slug: string } | null }>>(
      `/items/products?filter[status][_eq]=published&fields=id,category_id.slug,brand_id.slug&limit=-1`,
    ),
  ]);
  const categoryCount = new Map<string, number>();
  const brandCount = new Map<string, number>();
  for (const row of counts.data) {
    if (row.category_id?.slug) categoryCount.set(row.category_id.slug, (categoryCount.get(row.category_id.slug) ?? 0) + 1);
    if (row.brand_id?.slug) brandCount.set(row.brand_id.slug, (brandCount.get(row.brand_id.slug) ?? 0) + 1);
  }
  return {
    categories: categories.data
      .map((row) => ({ slug: row.slug, name: row.name_fa, count: categoryCount.get(row.slug) ?? 0 }))
      .filter((facet) => facet.count > 0),
    brands: brands.data
      .map((row) => ({ slug: row.slug, name: row.name_fa, count: brandCount.get(row.slug) ?? 0 }))
      .filter((facet) => facet.count > 0),
  };
}

export { DirectusError };
