import type { Product, ProductColor } from "@/types";

/**
 * WooCommerce → storefront UI mapping.
 *
 * WooCommerce Store API products are the source for the storefront. The
 * mapping produces the exact same `Product` shape the UI already consumes, so
 * no components change when `BACKEND=woocommerce`.
 *
 * Store API product (trimmed to what we use):
 *   { id, name, slug, permalink, short_description, description,
 *     prices: { price, regular_price, sale_price, currency_code, ... },
 *     is_on_sale, is_in_stock, stock_availability, images[], categories[],
 *     brands[], attributes[] }
 */

export type WooStoreImage = {
  id: number;
  src: string;
  name: string;
  alt: string;
};

export type WooStoreTerm = {
  id: number;
  name: string;
  slug: string;
  count?: number;
};

export type WooStoreProduct = {
  id: number;
  name: string;
  slug: string;
  permalink: string;
  sku?: string | null;
  date_created?: string | null;
  short_description: string | null;
  description: string | null;
  is_on_sale?: boolean;
  is_in_stock?: boolean;
  prices?: {
    price: number | string | null;
    regular_price: number | string | null;
    sale_price: number | string | null;
    currency_code?: string;
    /** Number of decimal places in the store currency (e.g. 2 for IRT). */
    currency_minor_unit?: number;
  };
  images?: WooStoreImage[];
  categories?: WooStoreTerm[];
  brands?: WooStoreTerm[];
  attributes?: {
    id?: number;
    name: string;
    taxonomy?: string;
    has_variations?: boolean;
    terms?: { id: number; name: string; slug: string }[];
  }[];
  variations?: { id: number; attributes: Record<string, string>; }[];
};

/** Convert a Woo Store API price (minor units) to a major-unit number. */
function toNumber(value: number | string | null | undefined, minorUnit = 0): number {
  if (value === null || value === undefined || value === "") return 0;
  const parsed = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(parsed)) return 0;
  const places = Number.isInteger(minorUnit) && minorUnit > 0 && minorUnit <= 4 ? minorUnit : 0;
  return parsed / 10 ** places;
}

function pickAttr(attributes: WooStoreProduct["attributes"], ...names: string[]): string | undefined {
  if (!attributes) return undefined;
  const lowered = names.map((name) => name.toLowerCase());
  const found = attributes.find((attr) => {
    const attrName = (attr.name ?? "").toLowerCase();
    return lowered.includes(attrName);
  });
  if (!found) return undefined;
  return found.terms?.map((term) => term.name).filter(Boolean).join("، ");
}

export function mapStoreProduct(row: WooStoreProduct): Product {
  const minorUnit = row.prices?.currency_minor_unit;
  const price = toNumber(row.prices?.price, minorUnit);
  const regular = toNumber(row.prices?.regular_price, minorUnit);
  const sale = toNumber(row.prices?.sale_price, minorUnit);
  const hasSale = sale > 0 && sale !== regular;

  const images = (row.images ?? []).map((image) => image.src).filter(Boolean);

  const colors: ProductColor[] = (row.attributes ?? [])
    .filter((attr) => (attr.taxonomy ?? attr.name ?? "").toLowerCase().includes("color") || (attr.name ?? "").toLowerCase() === "رنگ")
    .flatMap((attr) =>
      (attr.terms ?? []).map((term) => ({
        name: term.name,
        // Woo color swatch hex lives in term meta; fall back to neutral.
        value: "#565a56",
      })),
    );

  const category = row.categories?.[0]?.slug ?? "other";
  const categoryLabel = row.categories?.[0]?.name ?? null;
  const brand = row.brands?.[0]?.name ?? "";

  let isNew = false;
  if (row.date_created) {
    const created = new Date(row.date_created).getTime();
    if (Number.isFinite(created)) {
      isNew = Date.now() - created < 45 * 24 * 60 * 60 * 1000;
    }
  }

  const specifications: [string, string][] = [
    ["جنس فریم", pickAttr(row.attributes, "frame_material", "جنس فریم", "material")],
    ["فرم فریم", pickAttr(row.attributes, "frame_shape", "فرم فریم", "shape")],
    ["نوع عدسی", pickAttr(row.attributes, "lens_type", "نوع عدسی")],
    ["رنگ عدسی", pickAttr(row.attributes, "lens_color", "رنگ عدسی")],
    ["رنگ فریم", pickAttr(row.attributes, "frame_color", "رنگ فریم")],
    ["مناسب برای", pickAttr(row.attributes, "target_audience", "مناسب برای", "audience")],
  ].filter((pair): pair is [string, string] => Boolean(pair[1]));

  return {
    id: String(row.id),
    name: row.name,
    slug: row.slug,
    price: hasSale ? sale : price,
    basePrice: regular || price,
    onSale: hasSale,
    images,
    category,
    categoryLabel,
    description: row.description ?? row.short_description ?? "",
    brand,
    brandSlug: row.brands?.[0]?.slug ?? null,
    specifications,
    availableColors: colors,
    isFeatured: false,
    inStock: row.is_in_stock ?? true,
    stockQuantity: 0,
    isNew,
    sku: row.sku ?? null,
  };
}