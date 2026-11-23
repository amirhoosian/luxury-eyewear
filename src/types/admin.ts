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
  /** Browser-facing preview URL (WooCommerce media source; Directus omits it). */
  src?: string | null;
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
  uv_protection?: string | null;
  main_image: string | null;
  /** WooCommerce: whether stock is managed at product level. */
  manage_stock?: boolean;
  /** WooCommerce: cumulative units sold (for best-selling). */
  total_sales?: number;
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
  /** ONYX lifecycle stage (payment + fulfilment combined). */
  stage?: string;
  stage_label?: string;
  stage_message?: string;
  payment_status?: string;
  fulfillment_status?: string;
  currency: string;
  subtotal: string;
  discount_total: string;
  shipping_total: string;
  total: string;
  shipping_address_snapshot: AdminShippingAddress | null;
  discount_code: string | null;
  shipping_method_name: string | null;
  customer_note?: string | null;
  location?: { latitude: number; longitude: number; source?: string | null } | null;
  paid_at: string | null;
  date_created: string;
  customer: AdminCustomerBrief | null;
  items?: AdminOrderItem[];
  payments?: AdminOrderPayment[];
  shipments?: AdminOrderShipment[];
  refunds?: AdminOrderRefund[];
  tracking?: { carrier_name: string; tracking_number: string; shipped_at: string | null } | null;
  history?: {
    at: string;
    kind: string;
    from: string | null;
    to: string;
    actor: string;
  }[];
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
  building_number?: string | null;
  unit_number?: string | null;
  neighborhood?: string | null;
  instructions?: string | null;
  latitude?: number | null;
  longitude?: number | null;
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

export type AdminMessageReply = { id: string; author: string; body: string; date: string };

export type AdminMessage = {
  id: string;
  subject: string;
  name: string;
  email: string;
  phone: string | null;
  body: string;
  status: "new" | "open" | "waiting" | "resolved";
  assignee: string | null;
  assignee_name: string | null;
  read: boolean;
  replies: AdminMessageReply[];
  date_created: string;
  updated_at: string;
};

export type AdminMessageListPage = {
  messages: AdminMessage[];
  total: number;
  page: number;
  per_page: number;
  total_pages: number;
  assignees: { id: string; name: string; email: string }[];
  unanswered: number;
};

export type AnnouncementStatus = "draft" | "scheduled" | "published" | "expired";
export type AnnouncementStyle = "default" | "urgent" | "promo";

export type AdminAnnouncement = {
  id: string;
  title: string;
  message: string;
  image: string | null;
  link: string | null;
  link_text: string | null;
  priority: number;
  style: AnnouncementStyle;
  published: boolean;
  status: AnnouncementStatus;
  starts_at: string | null;
  ends_at: string | null;
  date_created: string;
  updated_at: string;
};

export type TelegramSettings = { configured: boolean; enabled: boolean };

export type TelegramTestResult = {
  ok: boolean;
  message?: string;
  bot?: { id: number | null; username: string | null; first_name: string | null };
};

export type BrandVideoConfig = {
  enabled: boolean;
  title: string;
  description: string;
  videoUrl: string;
  posterUrl: string;
  updatedAt: string | null;
  isDefault: boolean;
};

export type DashboardSalesTrendPoint = { date: string; label: string; revenue: number; orders: number };

export type DashboardData = {
  summary: OperationsSummary | null;
  totalRevenue: string;
  todayOrders: number;
  lowStockProducts: { id: number; name_fa: string; stock_quantity: number; slug: string }[];
  recentOrders: AdminOrder[];
  bestSelling: { id: number; name_fa: string; slug: string }[];
  recentCustomers: { id: number; first_name: string; last_name: string; date_created: string | null }[];
  totals: { products: number; orders: number; customers: number };
  /* WooCommerce dashboard extensions (optional for the Directus path). */
  todayRevenue?: string;
  monthRevenue?: string;
  pendingOrders?: number;
  averageOrderValue?: string;
  newCustomers?: number;
  outOfStockProducts?: { id: number; name_fa: string; stock_quantity: number; slug: string }[];
  salesTrend?: DashboardSalesTrendPoint[];
  statusCounts?: Record<string, number>;
  paymentsAwaitingReview?: number;
  messagesUnanswered?: number;
  announcementsActive?: number;
};
