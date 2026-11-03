"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { CartContextValue, CartItem, Product, ProductColor } from "@/types";

const CART_STORAGE_KEY = "nava-eyewear-cart";
const CartContext = createContext<CartContextValue | undefined>(undefined);

function sameColor(first: ProductColor, second: ProductColor): boolean {
  return first.name === second.name && first.value === second.value;
}

function safeQuantity(quantity: number): number {
  return Number.isFinite(quantity) ? Math.max(0, Math.floor(quantity)) : 0;
}

function isProductColor(value: unknown): value is ProductColor {
  if (typeof value !== "object" || value === null) return false;
  return "name" in value && typeof value.name === "string" && "value" in value && typeof value.value === "string";
}

function isCartItem(value: unknown): value is CartItem {
  if (typeof value !== "object" || value === null || !("product" in value) || !("quantity" in value) || !("selectedColor" in value)) return false;
  if (typeof value.quantity !== "number" || value.quantity < 1 || !Number.isInteger(value.quantity) || !isProductColor(value.selectedColor)) return false;
  const product = value.product;
  if (typeof product !== "object" || product === null) return false;
  if (
    !("id" in product) || typeof product.id !== "string" ||
    !("name" in product) || typeof product.name !== "string" ||
    !("slug" in product) || typeof product.slug !== "string" ||
    !("price" in product) || typeof product.price !== "number" || !Number.isInteger(product.price) || product.price < 0 ||
    !("images" in product) || !Array.isArray(product.images) || product.images.length === 0 || !product.images.every((image) => typeof image === "string") ||
    !("category" in product) || typeof product.category !== "string" || !["sunglasses", "optical", "limited"].includes(product.category) ||
    !("description" in product) || typeof product.description !== "string" ||
    !("dimensions" in product) || typeof product.dimensions !== "object" || product.dimensions === null ||
    !("availableColors" in product) || !Array.isArray(product.availableColors) || product.availableColors.length === 0 || !product.availableColors.every(isProductColor)
  ) return false;

  return "frameWidth" in product.dimensions && typeof product.dimensions.frameWidth === "number" &&
    "bridgeWidth" in product.dimensions && typeof product.dimensions.bridgeWidth === "number" &&
    "templeLength" in product.dimensions && typeof product.dimensions.templeLength === "number";
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);

  useEffect(() => {
    const savedCart = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!savedCart) return;

    try {
      const parsedCart: unknown = JSON.parse(savedCart);
      if (Array.isArray(parsedCart)) {
        // The browser is the persistence boundary; validate its untrusted contents before using them.
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setCart(parsedCart.filter(isCartItem));
      }
    } catch {
      window.localStorage.removeItem(CART_STORAGE_KEY);
    }
  }, []);

  useEffect(() => {
    window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
  }, [cart]);

  const addItem = useCallback(
    (product: Product, selectedColor: ProductColor, quantity = 1) => {
      const amount = safeQuantity(quantity);
      if (amount === 0) return;

      setCart((currentCart) => {
        const existingIndex = currentCart.findIndex(
          (item) => item.product.id === product.id && sameColor(item.selectedColor, selectedColor),
        );

        if (existingIndex === -1) {
          return [...currentCart, { product, selectedColor, quantity: amount }];
        }

        return currentCart.map((item, index) =>
          index === existingIndex ? { ...item, quantity: item.quantity + amount } : item,
        );
      });
      setIsCartOpen(true);
    },
    [],
  );

  const removeItem = useCallback((id: string, selectedColor?: ProductColor) => {
    setCart((currentCart) =>
      currentCart.filter(
        (item) =>
          item.product.id !== id ||
          (selectedColor !== undefined && !sameColor(item.selectedColor, selectedColor)),
      ),
    );
  }, []);

  const updateQuantity = useCallback(
    (id: string, selectedColor: ProductColor, quantity: number) => {
      const amount = safeQuantity(quantity);
      if (amount === 0) {
        removeItem(id, selectedColor);
        return;
      }

      setCart((currentCart) =>
        currentCart.map((item) =>
          item.product.id === id && sameColor(item.selectedColor, selectedColor)
            ? { ...item, quantity: amount }
            : item,
        ),
      );
    },
    [removeItem],
  );

  const clearCart = useCallback(() => setCart([]), []);
  const openCart = useCallback(() => setIsCartOpen(true), []);
  const closeCart = useCallback(() => setIsCartOpen(false), []);

  const value = useMemo<CartContextValue>(
    () => ({
      cart,
      totalItems: cart.reduce((total, item) => total + item.quantity, 0),
      totalPrice: cart.reduce((total, item) => total + item.product.price * item.quantity, 0),
      isCartOpen,
      openCart,
      closeCart,
      addItem,
      removeItem,
      updateQuantity,
      clearCart,
    }),
    [addItem, cart, clearCart, closeCart, isCartOpen, openCart, removeItem, updateQuantity],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart باید داخل CartProvider استفاده شود.");
  }
  return context;
}
