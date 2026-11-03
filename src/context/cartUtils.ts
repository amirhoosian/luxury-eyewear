import type { CartItem, Coupon, Product, ProductColor } from "@/types";

const MAX_SAFE_TOTAL = Number.MAX_SAFE_INTEGER;

export function sameColor(first: ProductColor, second: ProductColor): boolean {
  return first.name === second.name && first.value === second.value;
}

export function safePrice(price: number): number {
  const rounded = Math.round(price);
  return Number.isFinite(price) && Number.isSafeInteger(rounded) && rounded >= 0 ? rounded : 0;
}

export function safeQuantity(quantity: number): number {
  return Number.isFinite(quantity) ? Math.min(MAX_SAFE_TOTAL, Math.max(1, Math.floor(quantity))) : 1;
}

export function addQuantity(quantity: number): number {
  return Number.isFinite(quantity) && quantity >= 1 ? Math.min(MAX_SAFE_TOTAL, Math.floor(quantity)) : 0;
}

export function calculateSubtotal(cart: CartItem[]): number {
  return cart.reduce((total, item) => {
    const lineTotal = calculateLineTotal(item.product.price, item.quantity);
    return Number.isFinite(lineTotal) ? Math.min(MAX_SAFE_TOTAL, total + lineTotal) : MAX_SAFE_TOTAL;
  }, 0);
}

export function calculateLineTotal(price: number, quantity: number): number {
  const lineTotal = safePrice(price) * safeQuantity(quantity);
  return Number.isFinite(lineTotal) ? Math.min(MAX_SAFE_TOTAL, lineTotal) : MAX_SAFE_TOTAL;
}

export function calculateDiscount(subtotal: number, coupon: Coupon | null): number {
  const safeSubtotal = Number.isFinite(subtotal) ? Math.max(0, Math.round(subtotal)) : 0;
  if (!coupon || safeSubtotal <= 0) return 0;
  const value = Number.isFinite(coupon.discountValue) ? coupon.discountValue : 0;
  const rawDiscount = coupon.discountType === "percentage"
    ? safeSubtotal * Math.max(0, Math.min(100, value)) / 100
    : Math.max(0, value);
  return Math.min(safeSubtotal, Math.max(0, Math.round(rawDiscount)));
}

export function calculateTotal(subtotal: number, discount: number): number {
  const safeSubtotal = Number.isFinite(subtotal) ? Math.max(0, Math.round(subtotal)) : 0;
  const safeDiscount = Number.isFinite(discount) ? Math.max(0, Math.round(discount)) : 0;
  return Math.max(0, safeSubtotal - Math.min(safeSubtotal, safeDiscount));
}

export function mergeCartItems(items: CartItem[]): CartItem[] {
  return items.reduce<CartItem[]>((merged, item) => {
    const existing = merged.find((current) => current.product.id === item.product.id && sameColor(current.selectedColor, item.selectedColor));
    if (!existing) return [...merged, { ...item, quantity: safeQuantity(item.quantity) }];
    existing.quantity = safeQuantity(existing.quantity + safeQuantity(item.quantity));
    return merged;
  }, []);
}

export function isValidProduct(value: unknown): value is Product {
  if (!isRecord(value)) return false;
  const product = value;
  const dimensions = product.dimensions;
  const colors = product.availableColors;
  if (!isRecord(dimensions)) return false;
  return typeof product.id === "string" && typeof product.name === "string" && typeof product.slug === "string" &&
    typeof product.price === "number" && Number.isFinite(product.price) && Number.isSafeInteger(Math.round(product.price)) && product.price >= 0 &&
    Array.isArray(product.images) && product.images.length > 0 && product.images.every((image) => typeof image === "string") &&
    (product.category === "sunglasses" || product.category === "optical" || product.category === "limited") &&
    typeof product.description === "string" &&
    typeof dimensions.frameWidth === "number" && Number.isFinite(dimensions.frameWidth) &&
    typeof dimensions.bridgeWidth === "number" && Number.isFinite(dimensions.bridgeWidth) &&
    typeof dimensions.templeLength === "number" && Number.isFinite(dimensions.templeLength) &&
    Array.isArray(colors) && colors.length > 0 && colors.every(isValidColor);
}

function isValidColor(value: unknown): value is ProductColor {
  if (!isRecord(value)) return false;
  const color = value;
  return typeof color.name === "string" && typeof color.value === "string";
}

export function isValidCartItem(value: unknown): value is CartItem {
  if (!isRecord(value)) return false;
  const item = value;
  return isValidProduct(item.product) && typeof item.quantity === "number" && Number.isFinite(item.quantity) &&
    item.quantity >= 1 && Number.isSafeInteger(item.quantity) && isValidColor(item.selectedColor);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}
