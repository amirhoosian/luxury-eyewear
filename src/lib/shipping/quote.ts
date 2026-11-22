import type { ShippingArea, ShippingMethod, ShippingQuote, ShippingZone } from "./types";
import { calculateShippingCost, methodServesAddress } from "./settings";

const STORE_CURRENCY = "IRT";

/**
 * Build the authoritative, storefront-facing shipping quote.
 *
 * Disabled methods and methods whose service area does not cover the address
 * are excluded. The returned `price` is always computed from stored settings;
 * clients may display it but must never submit it as an order total.
 */
export function quoteShippingMethods(
  zones: ShippingZone[],
  address: ShippingArea,
  subtotal: number | string,
): ShippingQuote {
  const subtotalValue = Number(subtotal);
  const available: ShippingMethod[] = [];

  for (const zone of zones) {
    for (const method of zone.methods) {
      if (!method.active) continue;
      if (!methodServesAddress(method, address)) continue;
      const cost = calculateShippingCost(method, Number.isFinite(subtotalValue) ? subtotalValue : 0);
      available.push({
        ...method,
        available: true,
        price: cost.requires_confirmation ? null : String(cost.amount),
        requires_confirmation: cost.requires_confirmation,
      });
    }
  }

  available.sort((a, b) => {
    if (a.sort_order !== b.sort_order) return a.sort_order - b.sort_order;
    if (a.zone_id !== b.zone_id) return a.zone_id - b.zone_id;
    return a.id - b.id;
  });

  const defaultMethod = available.find((method) => method.is_default) ?? available[0] ?? null;

  return {
    methods: available,
    default_method_id: defaultMethod?.id ?? null,
    currency: STORE_CURRENCY,
    subtotal: String(Number.isFinite(subtotalValue) ? subtotalValue : 0),
  };
}

export function findShippingMethod(
  zones: ShippingZone[],
  methodId: number,
): { method: ShippingMethod; zone: ShippingZone } | null {
  for (const zone of zones) {
    const method = zone.methods.find((entry) => entry.id === methodId);
    if (method) return { method, zone };
  }
  return null;
}

export function flattenShippingMethods(zones: ShippingZone[]): ShippingMethod[] {
  return zones.flatMap((zone) => zone.methods);
}