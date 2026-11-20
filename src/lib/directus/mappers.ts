import type { Product, ProductColor } from "@/types";
import type { DirectusProduct, DirectusProductVariant } from "./types";

/** تبدیل پاسخ Directus به ساختارهای رابط کاربری (تابع خالص؛ بدون دسترسی شبکه). */

export function effectivePrice(
  price: string,
  salePrice: string | null,
): number {
  const value = Number(salePrice ?? price);
  return Number.isFinite(value) ? value : 0;
}

export function variantPrice(variant: DirectusProductVariant): number {
  return effectivePrice(variant.price ?? "0", variant.sale_price);
}

export function assetUrl(
  baseUrl: string,
  fileId: string | null | undefined,
  params?: { width?: number; height?: number },
): string | null {
  if (!fileId) return null;
  const query = new URLSearchParams();
  if (params?.width) query.set("width", String(params.width));
  if (params?.height) query.set("height", String(params.height));
  if (query.size > 0) query.set("format", "webp");
  const suffix = query.size > 0 ? `?${query.toString()}` : "";
  // Use the Next.js asset proxy instead of direct Directus URL
  // This handles authentication and caching properly
  return `/api/assets/${fileId}${suffix}`;
}

export function mapProduct(row: DirectusProduct, baseUrl: string): Product {
  const images = (row.images ?? [])
    .slice()
    .sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0))
    .map((entry) => assetUrl(baseUrl, entry.image))
    .filter((url): url is string => Boolean(url));

  const colors: ProductColor[] = (row.variants ?? []).map((variant) => ({
    name: variant.name_fa ?? variant.name_en ?? `گزینه ${variant.id}`,
    value:
      typeof variant.attributes?.color === "string"
        ? variant.attributes.color
        : "#565a56",
    variantId: variant.id,
  }));

  const isNew = row.date_created
    ? Date.now() - new Date(row.date_created).getTime() < 45 * 24 * 60 * 60 * 1000
    : false;

  return {
    id: String(row.id),
    name: row.name_fa || row.name_en || row.slug,
    slug: row.slug,
    price: effectivePrice(row.price, row.sale_price),
    basePrice: Number(row.price) || 0,
    onSale:
      row.sale_price != null &&
      Number(row.sale_price) > 0 &&
      Number(row.sale_price) !== Number(row.price),
    images,
    category: row.category_id?.slug ?? "other",
    categoryLabel: row.category_id?.name_fa ?? null,
    description: row.description_fa ?? row.description_en ?? "",
    specifications: [
      ["جنس فریم", row.frame_material],
      ["فرم فریم", row.frame_shape],
      ["نوع عدسی", row.lens_type],
      ["رنگ عدسی", row.lens_color],
      ["رنگ فریم", row.frame_color],
      ["مناسب برای", row.target_audience],
    ].filter((pair): pair is [string, string] => Boolean(pair[1])),
    availableColors: colors,
    brand: row.brand_id?.name_fa ?? row.brand_id?.name_en ?? "",
    brandSlug: row.brand_id?.slug ?? null,
    isFeatured: Boolean(row.is_featured),
    inStock: row.availability === "in_stock" && row.stock_quantity > 0,
    stockQuantity: row.stock_quantity,
    isNew,
    sku: row.sku ?? null,
  };
}
