"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { findCoupon } from "@/data/coupons";
import type { CartContextValue, CartItem, Coupon, Product, ProductColor } from "@/types";
import {
  addQuantity,
  calculateDiscount,
  calculateSubtotal,
  calculateTotal,
  isValidCartItem,
  isValidProduct,
  mergeCartItems,
  safeQuantity,
  sameColor,
} from "@/context/cartUtils";

const CART_STORAGE_KEY = "nava-eyewear-cart";
const COUPON_STORAGE_KEY = "nava-eyewear-coupon";
const CartContext = createContext<CartContextValue | undefined>(undefined);

export function CartProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [hasHydrated, setHasHydrated] = useState(false);

  useEffect(() => {
    const savedCart = window.localStorage.getItem(CART_STORAGE_KEY);
    const savedCoupon = findCoupon(window.localStorage.getItem(COUPON_STORAGE_KEY) ?? "");
    try {
      const parsed: unknown = savedCart ? JSON.parse(savedCart) : [];
      if (Array.isArray(parsed)) {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setCart(mergeCartItems(parsed.filter(isValidCartItem)));
      }
    } catch {
      window.localStorage.removeItem(CART_STORAGE_KEY);
    }
    setAppliedCoupon(savedCoupon ?? null);
    setHasHydrated(true);
  }, []);

  useEffect(() => {
    if (!hasHydrated) return;
    window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    if (appliedCoupon && cart.length > 0) window.localStorage.setItem(COUPON_STORAGE_KEY, appliedCoupon.code);
    else window.localStorage.removeItem(COUPON_STORAGE_KEY);
  }, [appliedCoupon, cart, hasHydrated]);

  useEffect(() => {
    if (cart.length !== 0 || !appliedCoupon) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setAppliedCoupon(null);
  }, [appliedCoupon, cart.length]);

  const addItem = useCallback((product: Product, selectedColor: ProductColor, quantity = 1) => {
    const amount = addQuantity(quantity);
    if (amount === 0 || !isValidProduct(product)) return;
    setCart((currentCart) => {
      const existingIndex = currentCart.findIndex((item) => item.product.id === product.id && sameColor(item.selectedColor, selectedColor));
      if (existingIndex === -1) return [...currentCart, { product, selectedColor, quantity: amount }];
      return currentCart.map((item, index) => index === existingIndex ? { ...item, quantity: safeQuantity(item.quantity) + amount } : item);
    });
    setIsCartOpen(true);
  }, []);

  const removeItem = useCallback((id: string, selectedColor?: ProductColor) => {
    setCart((currentCart) => currentCart.filter((item) => item.product.id !== id || (selectedColor !== undefined && !sameColor(item.selectedColor, selectedColor))));
  }, []);

  const updateQuantity = useCallback((id: string, selectedColor: ProductColor, quantity: number) => {
    const amount = safeQuantity(quantity);
    setCart((currentCart) => currentCart.map((item) => item.product.id === id && sameColor(item.selectedColor, selectedColor) ? { ...item, quantity: amount } : item));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
    setAppliedCoupon(null);
  }, []);
  const applyCoupon = useCallback((code: string) => {
    const coupon = findCoupon(code);
    if (!coupon) return { success: false, message: "کد تخفیف معتبر نیست یا منقضی شده است." };
    if (cart.length === 0) return { success: false, message: "برای اعمال کد تخفیف، سبد را پر کنید." };
    if (appliedCoupon?.code === coupon.code) return { success: false, message: "این کد تخفیف قبلاً اعمال شده است." };
    setAppliedCoupon(coupon);
    return { success: true, message: "کد تخفیف با موفقیت اعمال شد." };
  }, [appliedCoupon, cart.length]);
  const clearCoupon = useCallback(() => setAppliedCoupon(null), []);
  const openCart = useCallback(() => setIsCartOpen(true), []);
  const closeCart = useCallback(() => setIsCartOpen(false), []);

  const subtotal = useMemo(() => calculateSubtotal(cart), [cart]);
  const discountAmount = useMemo(() => calculateDiscount(subtotal, appliedCoupon), [appliedCoupon, subtotal]);
  const totalPrice = useMemo(() => calculateTotal(subtotal, discountAmount), [discountAmount, subtotal]);
  const value = useMemo<CartContextValue>(() => ({
    cart,
    totalItems: cart.reduce((total, item) => Math.min(Number.MAX_SAFE_INTEGER, total + safeQuantity(item.quantity)), 0),
    subtotal,
    discountAmount,
    totalPrice,
    appliedCoupon,
    isCartOpen,
    openCart,
    closeCart,
    addItem,
    removeItem,
    updateQuantity,
    clearCart,
    applyCoupon,
    clearCoupon,
  }), [addItem, appliedCoupon, applyCoupon, cart, clearCart, clearCoupon, closeCart, discountAmount, isCartOpen, openCart, removeItem, subtotal, totalPrice, updateQuantity]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const context = useContext(CartContext);
  if (!context) throw new Error("useCart باید داخل CartProvider استفاده شود.");
  return context;
}
