/**
 * تایپ‌های پنل مدیریت — بازتاب دقیق اسکیمای بک‌اند (bootstrap.mjs و
 * bootstrap-commerce.mjs) و پاسخ اکستنشن eyewear-commerce.
 */

export type AdminRole = "owner" | "manager";

export type AdminSessionInfo = {
  name: string;
  email: string;
  role: AdminRole;
};

export type AdminTaxonomy = {
  id: number;
  slug: string;
  name_fa: string;
  name_en: string | null;
  status: "published" | "draft" | "archived";
  /** شمارش محصولات منتشرشدهٔ هر دسته/برند (در سرور محاسبه می‌شود). */
  productCount: number;
};

export type AdminProductImage = {
  id: number;
  image: string | null;
  sort: number | null;
  alt_text_fa: string | null;
  alt_text_en: string | null;
  is_main: boolean | null;
};

export type AdminProductVariant = {
  id: number | null;
  sku: string;
  name_fa: string | null;
  name_en: string | null;
  price: string | null;
  sale_price: string | null;
  stock_quantity: number;
};

export type AdminProduct = {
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
  availability: "in_stock" | "out_of_stock" | "preorder";
  is_featured: boolean | null;
  status: "published" | "draft" | "archived";
  frame_material: string | null;
  frame_shape: string | null;
  lens_type: string | null;
  lens_color: string | null;
  frame_color: string | null;
  target_audience: string | null;
  main_image: string | null;
  brand_id: { id: number; slug: string; name_fa: string } | null;
  category_id: { id: number; slug: string; name_fa: string } | null;
  images: AdminProductImage[];
  variants: AdminProductVariant[];
  date_created: string | null;
};

export type AdminProductListPage = {
  products: AdminProduct[];
  total: number;
  page: number;
  perPage: number;
  totalPages: number;
};

export type AdminOrderItem = {
  id: number;
  product_id: number | null;
  product_name_fa: string;
  product_name_en: string | null;
  sku: string;
  quantity: number;
  unit_price: string;
  line_total: string;
};

export type AdminOrderPayment = {
  id: number;
  payment_type: string;
  status: string;
  amount: string;
  currency: string;
  transfer_date: string | null;
  reference_number: string | null;
  receipt_file_id: string | null;
  rejection_reason: string | null;
  submitted_at: string | null;
  reviewed_at: string | null;
};

export type AdminOrderShipment = {
  id: number;
  carrier_name: string;
  tracking_number: string;
  status: string;
  shipped_at: string | null;
  delivered_at: string | null;
};

export type AdminOrderRefund = {
  id: number;
  amount: string;
  reason: string;
  status: string;
  rejection_reason?: string | null;
  processed_at?: string | null;
};

export type AdminCustomerBrief = {
  userId: string | null;
  name: string;
  phone: string | null;
  email: string | null;
};

export type AdminOrder = {
  id: number;
  order_number: string;
  status: string;
  currency: string;
  subtotal: string;
  discount_total: string;
  shipping_total: string;
  total: string;
  shipping_address_snapshot: AdminShippingAddress | null;
  discount_code: string | null;
  shipping_method_name: string | null;
  paid_at: string | null;
  date_created: string;
  customer: AdminCustomerBrief | null;
  items?: AdminOrderItem[];
  payments?: AdminOrderPayment[];
  shipments?: AdminOrderShipment[];
  refunds?: AdminOrderRefund[];
};

export type AdminShippingAddress = {
  recipient_name?: string;
  phone?: string;
  country?: string;
  province?: string | null;
  city?: string;
  address_line1?: string;
  address_line2?: string | null;
  postal_code?: string;
};

export type AdminPaymentQueueItem = {
  id: number;
  order_id: number;
  amount: string;
  currency: string;
  reference_number: string | null;
  submitted_at: string | null;
  order_number: string;
  total: string;
};

export type AdminCustomerProfile = {
  id: number;
  userId: string | null;
  first_name: string;
  last_name: string;
  phone: string | null;
  status: string;
  email: string | null;
  date_created: string | null;
  ordersCount: number;
  totalSpent: string;
  addresses: {
    id: number;
    recipient_name: string;
    phone: string;
    city: string;
    address_line1: string;
    postal_code: string;
    is_default: boolean;
  }[];
};

export type AdminReview = {
  id: number;
  product_id: number | null;
  product_name: string | null;
  product_slug: string | null;
  customer_name: string;
  rating: number;
  title_fa: string | null;
  body_fa: string | null;
  status: string;
  date_created: string | null;
};

export type AdminDiscount = {
  id: number;
  code: string;
  discount_type: "percentage" | "fixed";
  value: string;
  minimum_order_value: string;
  starts_at: string | null;
  expires_at: string | null;
  usage_limit: number | null;
  usage_count: number;
  per_customer_limit: number | null;
  active: boolean;
};

export type AdminShippingMethod = {
  id: number;
  code: string;
  name_fa: string;
  name_en: string;
  cost: string;
  estimated_days: string | null;
  active: boolean;
};

export type AdminPaymentMethod = {
  id: number;
  code: string;
  name_fa: string;
  name_en: string;
  payment_type: string;
  active: boolean;
};

export type AdminManager = {
  id: string;
  email: string;
  first_name: string | null;
  last_name: string | null;
  status: string;
  date_created: string | null;
};

export type OperationsSummary = {
  orders_by_status: Record<string, number>;
  payments_awaiting_review: number;
  active_inventory_reservations: number;
};

export type DashboardData = {
  summary: OperationsSummary | null;
  totalRevenue: string;
  todayOrders: number;
  lowStockProducts: { id: number; name_fa: string; stock_quantity: number; slug: string }[];
  recentOrders: AdminOrder[];
  bestSelling: { id: number; name_fa: string; slug: string }[];
  recentCustomers: { id: number; first_name: string; last_name: string; date_created: string | null }[];
  totals: { products: number; orders: number; customers: number };
};
