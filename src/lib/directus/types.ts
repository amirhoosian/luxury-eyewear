export type DirectusProductImage = {
  id: number;
  sort: number | null;
  image: string | null;
  alt_text_fa: string | null;
  alt_text_en: string | null;
};

export type DirectusProductVariant = {
  id: number;
  name_fa: string | null;
  name_en: string | null;
  price: string | null;
  sale_price: string | null;
  stock_quantity: number;
  attributes: Record<string, unknown> | null;
};

export type DirectusProduct = {
  id: number;
  slug: string;
  name_fa: string;
  name_en: string | null;
  description_fa: string | null;
  description_en: string | null;
  sku: string;
  price: string;
  sale_price: string | null;
  stock_quantity: number;
  availability: "in_stock" | "out_of_stock" | "pre_order";
  is_featured: boolean | null;
  status: "published" | "draft" | "archived";
  date_created?: string | null;
  frame_material: string | null;
  frame_shape: string | null;
  lens_type: string | null;
  lens_color: string | null;
  frame_color: string | null;
  target_audience: string | null;
  brand_id: {
    id: number;
    slug: string;
    name_fa: string;
    name_en: string | null;
  } | null;
  category_id: {
    id: number;
    slug: string;
    name_fa: string;
    name_en: string | null;
  } | null;
  images?: DirectusProductImage[];
  variants?: DirectusProductVariant[];
};

export type DirectusTaxonomy = {
  id: number;
  slug: string;
  name_fa: string;
  name_en: string | null;
  status: "published" | "draft" | "archived";
};

export type DirectusReview = {
  id: number;
  product_id: number;
  customer_name: string | null;
  rating: number;
  title_fa: string | null;
  body_fa: string | null;
  status: string;
  date_created: string | null;
};

export type DirectusListResponse<T> = {
  data: T[];
  meta?: { filter_count?: number; total_count?: number };
};

export type DirectusAuthResponse = {
  data: {
    access_token: string;
    expires: number;
    refresh_token: string;
  };
};

export type DirectusUser = {
  id: string;
  email: string;
  first_name: string | null;
  last_name: string | null;
  role: string | null;
};

export type DirectusRole = {
  id: string;
  name: string;
  admin_access: boolean | null;
  app_access: boolean | null;
};

export type CommerceProfile = {
  id: number;
  first_name: string;
  last_name: string;
  phone: string | null;
  status: string;
};

export type CommerceAddress = {
  id: number;
  recipient_name: string;
  phone: string;
  country: string;
  province: string | null;
  city: string;
  neighborhood?: string | null;
  address_line1: string;
  address_line2: string | null;
  building_number?: string | null;
  unit_number?: string | null;
  postal_code: string;
  instructions?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  location_source?: "gps" | "map" | "search" | "manual" | null;
  is_default: boolean;
};

export type CommerceCartItem = {
  id: number;
  product_id: number;
  variant_id: number | null;
  quantity: number;
  name_fa: string;
  slug: string;
  product_status: string;
  product_price: string;
  product_sale_price: string | null;
  product_stock: number;
  variant_sku: string | null;
  variant_price: string | null;
  variant_sale_price: string | null;
  variant_stock: number | null;
  unit_price: string;
  line_total: string;
};

export type CommerceCart = {
  id: number | null;
  items: CommerceCartItem[];
  subtotal: string;
  item_count: number;
};

export type CommerceOrder = {
  id: number;
  order_number: string;
  status: string;
  currency: string;
  subtotal: string;
  discount_total: string;
  shipping_total: string;
  total: string;
  shipping_address_snapshot: string | null;
  paid_at: string | null;
  date_created: string;
  items?: {
    id: number;
    product_id: number;
    product_name_fa: string;
    sku: string;
    quantity: number;
    unit_price: string;
    line_total: string;
  }[];
};

export type CommerceShippingMethod = {
  id: number;
  code: string;
  name_en: string;
  name_fa: string;
  cost: string;
  estimated_days: string | null;
};
