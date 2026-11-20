/** Categories are sunglasses styles only (no optical/prescription eyewear). */
export type ProductCategory = "aviator" | "wayfarer" | "round" | "cat-eye" | "oversized" | "square" | "rectangle" | "sport" | "shield";

export type ProductColor = {
  name: string;
  value: string;
  /** شناسه گزینه (variant) در Directus؛ رنگ‌ها از گزینه‌های واقعی محصول می‌آیند. */
  variantId?: number;
};

export type FrameDimensions = {
  frameWidth: number;
  bridgeWidth: number;
  templeLength: number;
};

export type Product = {
  id: string;
  name: string;
  slug: string;
  price: number;
  basePrice: number;
  onSale: boolean;
  images: string[];
  category: string;
  categoryLabel: string | null;
  description: string;
  /** اسلاگ برند از Directus؛ برندهای واقعی در فاز بک‌اند تعریف شده‌اند. */
  brand: string;
  brandSlug: string | null;
  specifications: [string, string][];
  availableColors: ProductColor[];
  isFeatured: boolean;
  inStock: boolean;
  stockQuantity: number;
  /** New arrival (added within the last ~45 days), when the backend exposes a date. */
  isNew?: boolean;
  /** Manufacturer SKU, when the backend exposes it. */
  sku?: string | null;
};

export type ProductSortKey = "newest" | "price-asc" | "price-desc" | "featured" | "popularity";

export type CatalogFilters = {
  query?: string;
  category?: string;
  brand?: string;
  sort?: ProductSortKey;
  page?: number;
  perPage?: number;
  /** Minimum price (inclusive). */
  minPrice?: number;
  /** Maximum price (inclusive). */
  maxPrice?: number;
  /** Only products on sale. */
  sale?: boolean;
  /** Only in-stock products. */
  inStock?: boolean;
};

export type CatalogFacets = {
  brands: { slug: string; name: string; count: number }[];
  categories: { slug: string; name: string; count: number }[];
};

/** Normalized filters used by the catalog UI (all values resolved, not raw params). */
export type CatalogViewFilters = {
  query: string;
  category: string;
  brand: string;
  sort: ProductSortKey;
  minPrice?: number;
  maxPrice?: number;
  sale: boolean;
  inStock: boolean;
};

export type CatalogPage = {
  products: Product[];
  total: number;
  page: number;
  perPage: number;
  totalPages: number;
};

export type CartItem = {
  product: Product;
  quantity: number;
  selectedColor: ProductColor | null;
  variantId?: number | null;
  /** شناسه ردیف سبد سمت سرور برای کاربران واردشده. */
  serverItemId?: number;
};



export type CartFeedback = {
  id: number;
  kind: "success" | "error";
  text: string;
};

export type CartContextValue = {
  cart: CartItem[];
  totalItems: number;
  subtotal: number;
  totalPrice: number;
  isCartOpen: boolean;
  /** true وقتی سبد کاربر واردشده از سرور خوانده می‌شود. */
  serverCartActive: boolean;
  /** آخرین نتیجهٔ عملیات سبد؛ فقط بعد از تأیید سرور (یا عملیات محلی) تنظیم می‌شود. */
  feedback: CartFeedback | null;
  dismissFeedback: () => void;
  openCart: () => void;
  closeCart: () => void;
  addItem: (product: Product, selectedColor: ProductColor | null, quantity?: number) => Promise<void>;
  removeItem: (id: string, variantId?: number | null) => Promise<void>;
  updateQuantity: (id: string, variantId: number | null | undefined, quantity: number) => Promise<void>;
  clearCart: () => Promise<void>;
};

export type OrderItem = {
  productName: string;
  productSlug: string;
  colorName: string;
  quantity: number;
  price: number;
};

export type OrderStatus = "pending" | "processing" | "shipped" | "delivered" | "cancelled";

export type Order = {
  id: string;
  items: OrderItem[];
  total: number;
  status: OrderStatus;
  createdAt: string;
};

export type FavoriteContextValue = {
  favorites: string[];
  isFavorite: (productId: string) => boolean;
  toggleFavorite: (productId: string) => void;
  clearFavorites: () => void;
};
