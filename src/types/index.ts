export type ProductCategory = "sunglasses" | "optical" | "limited";

export type ProductColor = {
  name: string;
  value: string;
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
  images: string[];
  category: ProductCategory;
  description: string;
  dimensions: FrameDimensions;
  availableColors: ProductColor[];
  /** Demo-only house line; the Directus schema will provide the real brand relation. */
  brand: string;
  isFeatured?: boolean;
};

export type ProductSortKey = "newest" | "price-asc" | "price-desc" | "featured";

export type CatalogFilters = {
  query?: string;
  category?: ProductCategory | "all";
  brand?: string | "all";
  sort?: ProductSortKey;
};

export type CatalogFacets = {
  brands: { name: string; count: number }[];
  categories: { key: ProductCategory; label: string; count: number }[];
};

export type CartItem = {
  product: Product;
  quantity: number;
  selectedColor: ProductColor;
};

export type Coupon = {
  code: string;
  label: string;
  discountType: "percentage" | "fixed";
  discountValue: number;
  isDemo: boolean;
};

export type CouponApplyResult = {
  success: boolean;
  message: string;
};

export type CartContextValue = {
  cart: CartItem[];
  totalItems: number;
  subtotal: number;
  discountAmount: number;
  totalPrice: number;
  appliedCoupon: Coupon | null;
  isCartOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  addItem: (product: Product, selectedColor: ProductColor, quantity?: number) => void;
  removeItem: (id: string, selectedColor?: ProductColor) => void;
  updateQuantity: (id: string, selectedColor: ProductColor, quantity: number) => void;
  clearCart: () => void;
  applyCoupon: (code: string) => CouponApplyResult;
  clearCoupon: () => void;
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

export type DemoUser = {
  name: string;
  email: string;
  phone: string;
};

export type FavoriteContextValue = {
  favorites: string[];
  isFavorite: (productId: string) => boolean;
  toggleFavorite: (productId: string) => void;
  clearFavorites: () => void;
};

export type DemoAuthContextValue = {
  user: DemoUser | null;
  /** Registers the frontend demo session only; real auth arrives with the Directus phase. */
  signInDemo: (user: DemoUser) => void;
  signOutDemo: () => void;
};
