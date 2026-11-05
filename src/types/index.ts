export type ProductCategory = "sunglasses" | "optical" | "limited";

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
};

export type ProductSortKey = "newest" | "price-asc" | "price-desc" | "featured";

export type CatalogFilters = {
  query?: string;
  category?: string;
  brand?: string;
  sort?: ProductSortKey;
  page?: number;
  perPage?: number;
};

export type CatalogFacets = {
  brands: { slug: string; name: string; count: number }[];
  categories: { slug: string; name: string; count: number }[];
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



export type CartContextValue = {
  cart: CartItem[];
  totalItems: number;
  subtotal: number;
  totalPrice: number;
  isCartOpen: boolean;
  /** true وقتی سبد کاربر واردشده از سرور خوانده می‌شود. */
  serverCartActive: boolean;
  openCart: () => void;
  closeCart: () => void;
  addItem: (product: Product, selectedColor: ProductColor | null, quantity?: number) => Promise<void>;
  removeItem: (id: string, variantId?: number | null) => Promise<void>;
  updateQuantity: (id: string, variantId: number | null | undefined, quantity: number) => Promise<void>;
  clearCart: () => void;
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
