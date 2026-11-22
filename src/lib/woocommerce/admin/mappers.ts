import type {
  AdminCustomerProfile,
  AdminDiscount,
  AdminOrder,
  AdminProduct,
  AdminProductVariant,
  AdminShippingMethod,
  AdminTaxonomy,
} from "@/types/admin";

/**
 * WooCommerce wc/v3 → admin UI mapping.
 * Pure functions (no network). Kept in sync with the storefront mappers so the
 * custom ONYX dashboard renders real WooCommerce data.
 */

export type WooTerm = { id: number; name: string; slug: string; parent?: number; count?: number };

export type WooImage = { id: number; src: string; name?: string; alt?: string };

export type WooAttribute = {
  id: number;
  name: string;
  position?: number;
  visible?: boolean;
  variation?: boolean;
  options?: string[];
};

export type WooProduct = {
  id: number;
  name: string;
  slug: string;
  permalink?: string;
  date_created?: string;
  date_modified?: string;
  type?: "simple" | "variable" | "grouped" | "external";
  status?: "publish" | "draft" | "private" | "pending";
  featured?: boolean;
  catalog_visibility?: string;
  description?: string;
  short_description?: string;
  sku?: string;
  price?: string;
  regular_price?: string;
  sale_price?: string;
  on_sale?: boolean;
  purchasable?: boolean;
  total_sales?: number;
  stock_status?: "instock" | "outofstock" | "onbackorder";
  stock_quantity?: number | null;
  manage_stock?: boolean;
  backorders?: string;
  categories?: WooTerm[];
  brands?: WooTerm[];
  tags?: WooTerm[];
  images?: WooImage[];
  attributes?: WooAttribute[];
  variations?: number[];
};

export type WooVariation = {
  id: number;
  sku?: string;
  price?: string;
  regular_price?: string;
  sale_price?: string;
  stock_status?: string;
  stock_quantity?: number | null;
  manage_stock?: boolean;
  attributes?: { id?: number; name: string; option: string }[];
  image?: WooImage;
};

export type WooOrderItem = {
  id: number;
  name: string;
  product_id?: number;
  variation_id?: number;
  quantity: number;
  sku?: string;
  price?: number | string;
  total?: string;
};

export type WooBilling = {
  first_name?: string;
  last_name?: string;
  company?: string;
  address_1?: string;
  address_2?: string;
  city?: string;
  state?: string;
  postcode?: string;
  country?: string;
  email?: string;
  phone?: string;
};

export type WooOrder = {
  id: number;
  number?: string;
  status?: string;
  currency?: string;
  date_created?: string;
  date_paid?: string | null;
  total?: string;
  subtotal?: string;
  total_tax?: string;
  shipping_total?: string;
  discount_total?: string;
  customer_id?: number;
  customer_note?: string;
  billing?: WooBilling;
  shipping?: WooBilling;
  line_items?: WooOrderItem[];
  coupon_lines?: { code: string; discount?: string }[];
  shipping_lines?: { method_title?: string; total?: string }[];
  payment_method?: string;
  payment_method_title?: string;
  transaction_id?: string;
  meta_data?: { key: string; value: string }[];
};

export type WooCustomer = {
  id: number;
  date_created?: string;
  first_name?: string;
  last_name?: string;
  email?: string;
  username?: string;
  role?: string;
  billing?: WooBilling;
  orders_count?: number;
  total_spent?: string;
  is_paying_customer?: boolean;
};

export type WooCoupon = {
  id: number;
  code: string;
  amount?: string;
  discount_type?: "percent" | "fixed_cart" | "fixed_product";
  date_created?: string;
  date_expires?: string | null;
  usage_count?: number;
  usage_limit?: number | null;
  usage_limit_per_user?: number | null;
  minimum_amount?: string;
  individual_use?: boolean;
};

export type WooSettingsValue = { id: string; label: string; description?: string; type?: string; value: unknown; default?: unknown };

/* ------------------------------- helpers -------------------------------- */

function num(value: unknown): number {
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function firstAttr(attributes: WooAttribute[] | undefined, ...names: string[]): string | null {
  if (!attributes) return null;
  const lowered = names.map((name) => name.toLowerCase());
  const found = attributes.find((attr) => lowered.includes((attr.name ?? "").toLowerCase()));
  if (!found?.options?.length) return null;
  return found.options.filter(Boolean).join("، ");
}

function mapStatus(status: string | undefined): AdminProduct["status"] {
  switch (status) {
    case "publish":
      return "published";
    case "private":
      return "archived";
    default:
      return "draft";
  }
}

function mapAvailability(stockStatus: string | undefined): AdminProduct["availability"] {
  switch (stockStatus) {
    case "instock":
      return "in_stock";
    case "onbackorder":
      return "preorder";
    default:
      return "out_of_stock";
  }
}

export function mapAdminProduct(row: WooProduct, variations: WooVariation[] = []): AdminProduct {
  const categories = row.categories ?? [];
  const brands = row.brands ?? [];
  const primaryCategory = categories[0];
  const primaryBrand = brands[0];

  return {
    id: row.id,
    slug: row.slug,
    name_fa: row.name,
    name_en: null,
    description_fa: row.description ?? null,
    description_en: null,
    sku: row.sku ?? "",
    price: row.price ?? "0",
    sale_price: row.sale_price && row.sale_price !== "" ? row.sale_price : null,
    stock_quantity: row.manage_stock ? num(row.stock_quantity) : 0,
    manage_stock: Boolean(row.manage_stock),
    total_sales: num(row.total_sales),
    availability: mapAvailability(row.stock_status),
    is_featured: Boolean(row.featured),
    status: mapStatus(row.status),
    frame_material: firstAttr(row.attributes, "frame_material", "جنس فریم", "material"),
    frame_shape: firstAttr(row.attributes, "frame_shape", "فرم فریم", "shape", "frame shape"),
    lens_type: firstAttr(row.attributes, "lens_type", "نوع عدسی", "lens type"),
    lens_color: firstAttr(row.attributes, "lens_color", "رنگ عدسی", "lens color"),
    frame_color: firstAttr(row.attributes, "frame_color", "رنگ فریم", "frame color"),
    target_audience: firstAttr(row.attributes, "target_audience", "مناسب برای", "gender", "audience"),
    uv_protection: firstAttr(row.attributes, "uv_protection", "uv", "محافظت uv", "uv protection"),
    main_image: row.images?.[0]?.src ?? null,
    brand_id: primaryBrand ? { id: primaryBrand.id, slug: primaryBrand.slug, name_fa: primaryBrand.name } : null,
    category_id: primaryCategory ? { id: primaryCategory.id, slug: primaryCategory.slug, name_fa: primaryCategory.name } : null,
    images: (row.images ?? []).map((image, index) => ({
      id: image.id,
      // `image` is the backend reference used for updates (Woo media id).
      // `src` is the browser-facing preview URL.
      image: image.id ? String(image.id) : image.src ?? "",
      src: image.src,
      sort: index + 1,
      alt_text_fa: image.alt ?? null,
      alt_text_en: null,
      is_main: index === 0,
    })),
    variants: mapVariations(variations, row.attributes),
    date_created: row.date_created ?? null,
  };
}

export function mapVariations(rows: WooVariation[], _attributes?: WooAttribute[]): AdminProductVariant[] {
  return rows.map((variation) => {
    const colorOption = variation.attributes?.find((attr) => /color|رنگ/i.test(attr.name))?.option;
    const name =
      variation.attributes?.map((attr) => attr.option).filter(Boolean).join(" / ") ||
      colorOption ||
      `تنوع ${variation.id}`;
    return {
      id: variation.id,
      sku: variation.sku ?? "",
      name_fa: name,
      name_en: null,
      price: variation.price ?? null,
      sale_price: variation.sale_price && variation.sale_price !== "" ? variation.sale_price : null,
      stock_quantity: variation.manage_stock ? num(variation.stock_quantity) : 0,
    };
  });
}

function mapOrderStatus(status: string | undefined): string {
  // Woo statuses map closely to the admin labels; keep Woo's own keys.
  return status ?? "pending";
}

export function mapAdminOrder(row: WooOrder): AdminOrder {
  const billing = row.billing ?? {};
  const fullName = [billing.first_name, billing.last_name].filter(Boolean).join(" ").trim();
  let location: AdminOrder["location"] = null;
  try {
    const raw = row.meta_data?.find((entry) => entry.key === "onyx_location")?.value;
    if (raw) {
      const parsed = JSON.parse(raw) as { latitude?: unknown; longitude?: unknown; source?: unknown };
      if (typeof parsed.latitude === "number" && typeof parsed.longitude === "number") {
        location = {
          latitude: parsed.latitude,
          longitude: parsed.longitude,
          source: typeof parsed.source === "string" ? parsed.source : null,
        };
      }
    }
  } catch {
    location = null;
  }
  return {
    id: row.id,
    order_number: row.number ? `#${row.number}` : `#${row.id}`,
    status: mapOrderStatus(row.status),
    currency: row.currency ?? "IRT",
    subtotal: row.subtotal ?? "0",
    discount_total: row.discount_total ?? "0",
    shipping_total: row.shipping_total ?? "0",
    total: row.total ?? "0",
    shipping_address_snapshot: {
      recipient_name: fullName || undefined,
      phone: billing.phone || undefined,
      country: billing.country || undefined,
      province: billing.state || null,
      city: billing.city || undefined,
      address_line1: [billing.address_1, billing.address_2].filter(Boolean).join(" ") || undefined,
      postal_code: billing.postcode || undefined,
    },
    discount_code: row.coupon_lines?.[0]?.code ?? null,
    shipping_method_name: row.shipping_lines?.[0]?.method_title ?? null,
    customer_note: row.customer_note ?? null,
    location,
    paid_at: row.date_paid ?? null,
    date_created: row.date_created ?? new Date().toISOString(),
    customer: row.customer_id
      ? {
          userId: String(row.customer_id),
          name: fullName || "مهمان",
          phone: billing.phone || null,
          email: billing.email || null,
        }
      : null,
    items: (row.line_items ?? []).map((item) => ({
      id: item.id,
      product_id: item.product_id ?? null,
      product_name_fa: item.name,
      product_name_en: null,
      sku: item.sku ?? "",
      quantity: item.quantity,
      unit_price: String(item.price ?? "0"),
      line_total: item.total ?? "0",
    })),
    payments: [],
    shipments: [],
    refunds: [],
  };
}

export function mapAdminCustomer(row: WooCustomer): AdminCustomerProfile {
  const fullName = [row.first_name, row.last_name].filter(Boolean).join(" ").trim();
  return {
    id: row.id,
    userId: String(row.id),
    first_name: row.first_name ?? "",
    last_name: row.last_name ?? "",
    phone: row.billing?.phone ?? null,
    status: row.is_paying_customer ? "active" : "active",
    email: row.email ?? null,
    date_created: row.date_created ?? null,
    ordersCount: num(row.orders_count),
    totalSpent: row.total_spent ?? "0",
    addresses: row.billing
      ? [
          {
            id: row.id,
            recipient_name: fullName || row.username || "مشتری",
            phone: row.billing.phone ?? "",
            city: row.billing.city ?? "",
            address_line1: [row.billing.address_1, row.billing.address_2].filter(Boolean).join(" "),
            postal_code: row.billing.postcode ?? "",
            is_default: true,
          },
        ]
      : [],
  };
}

export function mapAdminDiscount(row: WooCoupon): AdminDiscount {
  const type = row.discount_type === "percent" ? "percentage" : "fixed";
  return {
    id: row.id,
    code: row.code,
    discount_type: type,
    value: row.amount ?? "0",
    minimum_order_value: row.minimum_amount ?? "0",
    starts_at: row.date_created ?? null,
    expires_at: row.date_expires ?? null,
    usage_limit: row.usage_limit ?? null,
    usage_count: num(row.usage_count),
    per_customer_limit: row.usage_limit_per_user ?? null,
    active: true,
  };
}

export function mapAdminShippingMethod(id: number, code: string, title: string, cost: string): AdminShippingMethod {
  return {
    id,
    code,
    name_fa: title,
    name_en: title,
    cost,
    estimated_days: null,
    active: true,
  };
}

export function mapAdminTerm(term: WooTerm): AdminTaxonomy {
  return {
    id: term.id,
    slug: term.slug,
    name_fa: term.name,
    name_en: null,
    status: "published",
    productCount: term.count ?? 0,
  };
}