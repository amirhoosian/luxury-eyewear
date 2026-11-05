import type { CartItem, Product, ProductColor } from "@/types";

const MAX_SAFE_TOTAL = Number.MAX_SAFE_INTEGER;

export function sameVariant(first: ProductColor | null, second: ProductColor | null): boolean {
  return (first?.variantId ?? null) === (second?.variantId ?? null);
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

export function mergeCartItems(items: CartItem[]): CartItem[] {
  return items.reduce<CartItem[]>((merged, item) => {
    const existing = merged.find(
      (current) => current.product.id === item.product.id && sameVariant(current.selectedColor, item.selectedColor),
    );
    if (!existing) return [...merged, { ...item, quantity: safeQuantity(item.quantity) }];
    existing.quantity = safeQuantity(existing.quantity + safeQuantity(item.quantity));
    return merged;
  }, []);
}

export function isValidProduct(value: unknown): value is Product {
  if (!isRecord(value)) return false;
  const product = value;
  return typeof product.id === "string" && product.id.length > 0 &&
    typeof product.name === "string" && product.name.length > 0 &&
    typeof product.slug === "string" &&
    typeof product.price === "number" && Number.isFinite(product.price) && product.price >= 0 &&
    Array.isArray(product.images) && product.images.every((image) => typeof image === "string") &&
    typeof product.description === "string" && typeof product.inStock === "boolean";
}

function isValidColor(value: unknown): value is ProductColor {
  if (!isRecord(value)) return false;
  const color = value;
  return typeof color.name === "string" && typeof color.value === "string" &&
    (color.variantId === undefined || (typeof color.variantId === "number" && Number.isSafeInteger(color.variantId)));
}

export function isValidCartItem(value: unknown): value is CartItem {
  if (!isRecord(value)) return false;
  const item = value;
  return isValidProduct(item.product) && typeof item.quantity === "number" && Number.isFinite(item.quantity) &&
    item.quantity >= 1 && Number.isSafeInteger(item.quantity) &&
    (item.selectedColor === null || isValidColor(item.selectedColor));
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}
