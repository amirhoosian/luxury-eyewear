import type { ShippingMethodInput } from "./types";

/**
 * Sensible, non-destructive defaults.
 *
 * Prices and delivery times are intentionally left unconfigured (empty cost)
 * because inventing them would misquote customers. The methods are usable
 * immediately as "to be confirmed" options; an administrator sets the actual
 * price/ETA in the shipping panel.
 */
export const DEFAULT_SHIPPING_METHODS: ShippingMethodInput[] = [
  {
    method_id: "flat_rate",
    name_fa: "ارسال با پست",
    name_en: "Postal delivery",
    description: "ارسال با شبکهٔ پستی؛ هزینه و زمان تحویل پس از ثبت سفارش هماهنگ می‌شود.",
    cost: "",
    estimated_days: null,
    active: true,
    default: true,
    sort_order: 1,
    regions: [],
  },
  {
    method_id: "flat_rate",
    name_fa: "ارسال با پیک",
    name_en: "Courier delivery",
    description: "ارسال با پیک شهری؛ هزینه و زمان تحویل پس از ثبت سفارش هماهنگ می‌شود.",
    cost: "",
    estimated_days: null,
    active: true,
    default: false,
    sort_order: 2,
    regions: [],
  },
];

export const DEFAULT_ZONE_NAME = "ایران";