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
};

export type CartItem = {
  product: Product;
  quantity: number;
  selectedColor: ProductColor;
};

export type CartContextValue = {
  cart: CartItem[];
  totalItems: number;
  totalPrice: number;
  isCartOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  addItem: (product: Product, selectedColor: ProductColor, quantity?: number) => void;
  removeItem: (id: string, selectedColor?: ProductColor) => void;
  updateQuantity: (id: string, selectedColor: ProductColor, quantity: number) => void;
  clearCart: () => void;
};
