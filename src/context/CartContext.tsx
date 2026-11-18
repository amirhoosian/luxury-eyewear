"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useSession } from "@/context/SessionContext";
import type { CommerceCart, CommerceCartItem } from "@/lib/directus/types";
import type { CartContextValue, CartFeedback, CartItem, Product, ProductColor } from "@/types";
import {
  addQuantity,
  calculateSubtotal,
  isValidCartItem,
  isValidProduct,
  mergeCartItems,
  safeQuantity,
} from "@/context/cartUtils";

const CART_STORAGE_KEY = "nava-eyewear-cart";
const CartContext = createContext<CartContextValue | undefined>(undefined);

type ServerCartResponse = { data: CommerceCart & { items: (CommerceCartItem & { product_id: number; variant_id: number | null })[] } };

export function CartProvider({ children }: { children: ReactNode }) {
  const { status } = useSession();
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [serverCartActive, setServerCartActive] = useState(false);
  const [hasHydrated, setHasHydrated] = useState(false);
  const [feedback, setFeedback] = useState<CartFeedback | null>(null);
  const mergedLocalRef = useRef(false);
  const [lastStatus, setLastStatus] = useState(status);

  const notify = useCallback((kind: CartFeedback["kind"], text: string) => {
    setFeedback({ id: Date.now() + Math.random(), kind, text });
  }, []);

  const dismissFeedback = useCallback(() => setFeedback(null), []);

  // بازگشت به سبد محلی هنگام خروج کاربر (تنظیم وضعیت در زمان رندر، الگوی توصیه‌شده React)
  if (lastStatus !== status) {
    setLastStatus(status);
    if (status === "guest" && serverCartActive) {
      setServerCartActive(false);
      setCart(JSON.parse(window.localStorage.getItem(CART_STORAGE_KEY) ?? "[]").filter(isValidCartItem));
    }
  }

  useEffect(() => {
    try {
      const savedCart = window.localStorage.getItem(CART_STORAGE_KEY);
      const parsed: unknown = savedCart ? JSON.parse(savedCart) : [];
      if (Array.isArray(parsed)) {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setCart(mergeCartItems(parsed.filter(isValidCartItem)));
      }
    } catch {
      window.localStorage.removeItem(CART_STORAGE_KEY);
    }
    setHasHydrated(true);
  }, []);

  useEffect(() => {
    if (!hasHydrated || serverCartActive) return;
    window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
  }, [cart, hasHydrated, serverCartActive]);

  const applyServerCart = useCallback((payload: { items: CommerceCartItem[] }) => {
    const mapped = payload.items.map(mapServerItem);
    setCart(mapped);
    setServerCartActive(true);
    // تکمیل تصاویر و جزئیات نمایشی از سرویس عمومی کاتالوگ
    const ids = [...new Set(payload.items.map((item) => String(item.product_id)))].join(",");
    if (ids) {
      void fetch(`/api/catalog/products?ids=${ids}`, { cache: "no-store" })
        .then((response) => (response?.ok ? response.json() : null))
        .then((enriched: { products?: Product[] } | null) => {
          if (!enriched?.products) return;
          setCart((current) => current.map((item) => {
            const full = enriched.products?.find((candidate) => candidate.id === item.product.id);
            return full ? { ...item, product: { ...full, price: item.product.price } } : item;
          }));
        })
        .catch(() => undefined);
    }
  }, []);

  // سبد سمت سرور فقط برای کاربران واردشده؛ سبد محلی مهمان‌ها پس از ورود به سبد سرور منتقل می‌شود.
  useEffect(() => {
    if (!hasHydrated || status === "loading") return;
    if (status === "guest" || serverCartActive) return;
    // پنل مدیریت از context سبد استفاده نمی‌کند و حساب مالک/مدیر پروفایل مشتری
    // ندارد؛ درخواست سبد سرور روی /admin از اکستنشن تجاری با خطای
    // «A customer profile is required.» رد می‌شد. سبد فقط در فروشگاه همگام می‌شود.
    const pathname = typeof window === "undefined" ? "" : window.location.pathname;
    if (pathname === "/admin" || pathname.startsWith("/admin/")) return;
    const sync = async () => {
      const localItems = JSON.parse(window.localStorage.getItem(CART_STORAGE_KEY) ?? "[]").filter(isValidCartItem) as CartItem[];
      if (!mergedLocalRef.current && localItems.length > 0) {
        mergedLocalRef.current = true;
        for (const item of localItems) {
          await fetch("/api/commerce/cart/items", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ product_id: Number(item.product.id), variant_id: item.variantId ?? null, quantity: item.quantity }),
          }).catch(() => undefined);
        }
        window.localStorage.removeItem(CART_STORAGE_KEY);
      }
      const response = await fetch("/api/commerce/cart", { cache: "no-store" }).catch(() => null);
      if (response?.ok) {
        const payload: ServerCartResponse = await response.json();
        if (payload?.data) applyServerCart(payload.data);
      }
    };
    void sync();
  }, [applyServerCart, hasHydrated, serverCartActive, status]);

  const addItem = useCallback(async (product: Product, selectedColor: ProductColor | null, quantity = 1) => {
    const amount = addQuantity(quantity);
    if (amount === 0 || !isValidProduct(product)) return;
    const variantId = selectedColor?.variantId ?? null;
    if (serverCartActive) {
      const response = await fetch("/api/commerce/cart/items", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ product_id: Number(product.id), variant_id: variantId, quantity: amount }),
      }).catch(() => null);
      const payload = response ? await response.json().catch(() => null) : null;
      if (!response?.ok || !payload?.data?.items) {
        notify("error", "افزودن به سبد خرید ممکن نشد. دوباره تلاش کنید.");
        throw new Error(payload?.message ?? "افزودن به سبد ممکن نشد.");
      }
      applyServerCart(payload.data);
      notify("success", "به سبد خرید اضافه شد.");
      setIsCartOpen(true);
      return;
    }
    setCart((currentCart) => {
      const existingIndex = currentCart.findIndex((item) => item.product.id === product.id && (item.variantId ?? null) === variantId);
      if (existingIndex === -1) {
        return [...currentCart, { product, selectedColor, variantId, quantity: amount }];
      }
      return currentCart.map((item, index) => (index === existingIndex ? { ...item, quantity: safeQuantity(item.quantity) + amount } : item));
    });
    notify("success", "به سبد خرید اضافه شد.");
    setIsCartOpen(true);
  }, [applyServerCart, notify, serverCartActive]);

  const removeItem = useCallback(async (id: string, variantId?: number | null) => {
    if (serverCartActive) {
      const item = cart.find((current) => current.product.id === id && (current.variantId ?? null) === (variantId ?? null));
      if (item?.serverItemId) {
        const response = await fetch(`/api/commerce/cart/items/${item.serverItemId}`, { method: "DELETE" }).catch(() => null);
        const payload = response ? await response.json().catch(() => null) : null;
        if (response?.ok && payload?.data?.items) {
          applyServerCart(payload.data);
          notify("success", "از سبد خرید حذف شد.");
        } else {
          notify("error", "حذف از سبد خرید ممکن نشد. دوباره تلاش کنید.");
        }
      }
      return;
    }
    setCart((currentCart) => currentCart.filter((item) => !(item.product.id === id && (item.variantId ?? null) === (variantId ?? null))));
    notify("success", "از سبد خرید حذف شد.");
  }, [applyServerCart, cart, notify, serverCartActive]);

  const updateQuantity = useCallback(async (id: string, variantId: number | null | undefined, quantity: number) => {
    const amount = safeQuantity(quantity);
    if (serverCartActive) {
      const item = cart.find((current) => current.product.id === id && (current.variantId ?? null) === (variantId ?? null));
      if (item?.serverItemId) {
        const response = await fetch(`/api/commerce/cart/items/${item.serverItemId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ quantity: amount }),
        }).catch(() => null);
        const payload = response ? await response.json().catch(() => null) : null;
        if (response?.ok && payload?.data?.items) {
          applyServerCart(payload.data);
          notify("success", "تعداد در سبد خرید به‌روزرسانی شد.");
        } else {
          notify("error", "به‌روزرسانی سبد خرید ممکن نشد. دوباره تلاش کنید.");
        }
      }
      return;
    }
    setCart((currentCart) => currentCart.map((item) => (item.product.id === id && (item.variantId ?? null) === (variantId ?? null) ? { ...item, quantity: amount } : item)));
    notify("success", "تعداد در سبد خرید به‌روزرسانی شد.");
  }, [applyServerCart, cart, notify, serverCartActive]);

  const clearCart = useCallback(async () => {
    if (serverCartActive) {
      const results = await Promise.all(
        cart
          .filter((item) => item.serverItemId)
          .map(async (item) => {
            const response = await fetch(`/api/commerce/cart/items/${item.serverItemId}`, { method: "DELETE" }).catch(() => null);
            return Boolean(response?.ok);
          }),
      );
      if (results.some((ok) => !ok)) {
        notify("error", "پاک کردن سبد خرید ممکن نشد. دوباره تلاش کنید.");
        return;
      }
    }
    setCart([]);
    window.localStorage.removeItem(CART_STORAGE_KEY);
    notify("success", "سبد خرید خالی شد.");
  }, [cart, notify, serverCartActive]);

  const subtotal = useMemo(() => calculateSubtotal(cart), [cart]);
  const totalItems = useMemo(
    () => cart.reduce((total, item) => Math.min(Number.MAX_SAFE_INTEGER, total + safeQuantity(item.quantity)), 0),
    [cart],
  );

  const value = useMemo<CartContextValue>(() => ({
    cart,
    totalItems,
    subtotal,
    discountAmount: 0,
    totalPrice: subtotal,
    isCartOpen,
    serverCartActive,
    feedback,
    dismissFeedback,
    openCart: () => setIsCartOpen(true),
    closeCart: () => setIsCartOpen(false),
    addItem,
    removeItem,
    updateQuantity,
    clearCart,
  }), [addItem, cart, clearCart, dismissFeedback, feedback, isCartOpen, removeItem, serverCartActive, subtotal, totalItems, updateQuantity]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

function mapServerItem(item: CommerceCartItem): CartItem {
  const selectedColor = item.variant_id
    ? { name: item.variant_sku ?? "گزینه انتخابی", value: "#565a56", variantId: item.variant_id }
    : null;
  return {
    product: {
      id: String(item.product_id),
      name: item.name_fa,
      slug: item.slug,
      price: Number(item.unit_price),
      basePrice: Number(item.product_sale_price ?? item.product_price),
      onSale: false,
      images: [],
      category: "",
      categoryLabel: null,
      description: "",
      brand: "",
      brandSlug: null,
      specifications: [],
      availableColors: [],
      isFeatured: false,
      inStock: item.product_status === "published",
      stockQuantity: item.product_stock,
    },
    quantity: item.quantity,
    selectedColor,
    variantId: item.variant_id,
    serverItemId: item.id,
  };
}

export function useCart(): CartContextValue {
  const context = useContext(CartContext);
  if (!context) throw new Error("useCart باید داخل CartProvider استفاده شود.");
  return context;
}
