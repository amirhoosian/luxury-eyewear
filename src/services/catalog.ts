import { categoryLabels, products } from "@/data/products";
import type { CatalogFacets, CatalogFilters, Product, ProductCategory, ProductSortKey } from "@/types";

/**
 * سرویس کاتالوگ: مرز تمیزِ اتصال آینده به Directus.
 * فعلاً روی داده‌های نمونه محلی کار می‌کند؛ امضای توابع طوری نوشته شده که
 * بعداً با درخواست‌های REST به مجموعه‌های محصولات Directus جایگزین شود.
 */

const sorters: Record<ProductSortKey, (a: Product, b: Product) => number> = {
  newest: (a, b) => b.id.localeCompare(a.id),
  "price-asc": (a, b) => a.price - b.price,
  "price-desc": (a, b) => b.price - a.price,
  featured: (a, b) => Number(Boolean(b.isFeatured)) - Number(Boolean(a.isFeatured)),
};

function matchesQuery(product: Product, query: string): boolean {
  const haystack = `${product.name} ${product.description} ${product.brand} ${categoryLabels[product.category]}`;
  return haystack.toLowerCase().includes(query.trim().toLowerCase());
}

export function listProducts(filters: CatalogFilters = {}): Product[] {
  const { query, category = "all", brand = "all", sort = "featured" } = filters;
  const result = products.filter((product) => {
    if (category !== "all" && product.category !== category) return false;
    if (brand !== "all" && product.brand !== brand) return false;
    if (query && !matchesQuery(product, query)) return false;
    return true;
  });
  return [...result].sort(sorters[sort]);
}

export function getProductBySlug(slug: string): Product | undefined {
  return products.find((product) => product.slug === slug);
}

export function getRelatedProducts(product: Product, limit = 4): Product[] {
  const sameCategory = products.filter((candidate) => candidate.id !== product.id && candidate.category === product.category);
  const others = products.filter((candidate) => candidate.id !== product.id && candidate.category !== product.category);
  return [...sameCategory, ...others].slice(0, limit);
}

export function getFeaturedProducts(limit = 4): Product[] {
  return products.filter((product) => product.isFeatured).slice(0, limit);
}

export function getBestsellingProducts(limit = 4): Product[] {
  // فاز دمو: پرفروش‌ترین‌ها از روی شناسه‌های ثابت؛ در فاز Directus از آمار فروش می‌آید.
  const bestsellingSlugs = ["sahand-black", "baran-clear", "mah-number-five", "nava-earth"];
  return bestsellingSlugs
    .map((slug) => products.find((product) => product.slug === slug))
    .filter((product): product is Product => Boolean(product))
    .slice(0, limit);
}

export function getCatalogFacets(): CatalogFacets {
  const brandCounts = new Map<string, number>();
  const categoryCounts = new Map<ProductCategory, number>();
  for (const product of products) {
    brandCounts.set(product.brand, (brandCounts.get(product.brand) ?? 0) + 1);
    categoryCounts.set(product.category, (categoryCounts.get(product.category) ?? 0) + 1);
  }
  return {
    brands: [...brandCounts.entries()].map(([name, count]) => ({ name, count })).sort((a, b) => a.name.localeCompare(b.name, "fa")),
    categories: [...categoryCounts.entries()]
      .map(([key, count]) => ({ key, label: categoryLabels[key], count }))
      .sort((a, b) => a.key.localeCompare(b.key)),
  };
}

export const catalogSortLabels: Record<ProductSortKey, string> = {
  newest: "جدیدترین",
  "price-asc": "ارزان‌ترین",
  "price-desc": "گران‌ترین",
  featured: "منتخب",
};
