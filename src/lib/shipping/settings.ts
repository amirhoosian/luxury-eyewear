import type { ShippingMethodInput, ShippingMethodSettings } from "./types";

/**
 * WooCommerce flat-rate methods only persist a small set of native settings.
 * ONYX stores its extended configuration in custom `onyx_*` setting keys so the
 * web admin remains the single source of truth without a database migration.
 */
export const SETTING_KEYS = {
  description: "onyx_description",
  estimatedDays: "onyx_estimated_days",
  freeThreshold: "onyx_free_threshold",
  active: "onyx_active",
  default: "onyx_default",
  sort: "onyx_sort",
  regions: "onyx_regions",
} as const;

export const SUPPORTED_METHOD_IDS = ["flat_rate", "free_shipping", "local_pickup"] as const;

export type RawWooSettings =
  | Record<string, { value?: string | number | null } | string | number | null>
  | undefined
  | null;

function readSetting(raw: RawWooSettings, key: string): string {
  if (!raw) return "";
  const entry = (raw as Record<string, unknown>)[key];
  if (entry && typeof entry === "object" && "value" in entry) {
    const value = (entry as { value?: unknown }).value;
    return value === null || value === undefined ? "" : String(value);
  }
  return entry === null || entry === undefined ? "" : String(entry);
}

function toBoolean(value: string, fallback: boolean): boolean {
  if (value === "") return fallback;
  return !["0", "false", "no", "off", "disabled"].includes(value.trim().toLowerCase());
}

export function parseRegions(value: string | string[] | null | undefined): string[] {
  const source = Array.isArray(value) ? value : String(value ?? "").split(/[,،|\n]/);
  const seen = new Set<string>();
  const regions: string[] = [];
  for (const item of source) {
    const region = item.trim();
    if (!region) continue;
    const key = region.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    regions.push(region);
  }
  return regions.slice(0, 30);
}

export function parseShippingSettings(
  raw: RawWooSettings,
  fallback: { method_id: string; method_title: string },
): ShippingMethodSettings {
  const title = readSetting(raw, "title") || fallback.method_title;
  const cost = readSetting(raw, "cost");
  const description = readSetting(raw, SETTING_KEYS.description).trim();
  const estimated = readSetting(raw, SETTING_KEYS.estimatedDays).trim();
  const threshold = readSetting(raw, SETTING_KEYS.freeThreshold).trim();
  const active = toBoolean(readSetting(raw, SETTING_KEYS.active), true);
  const isDefault = ["1", "true", "yes", "on"].includes(readSetting(raw, SETTING_KEYS.default).toLowerCase());
  const sortValue = Number(readSetting(raw, SETTING_KEYS.sort));
  const sort = Number.isFinite(sortValue) && sortValue >= 0 ? Math.floor(sortValue) : 0;

  return {
    title: title.trim() || fallback.method_title,
    cost: cost.trim(),
    description,
    estimated_days: estimated || null,
    free_shipping_threshold: threshold || null,
    active,
    is_default: isDefault,
    sort_order: sort,
    regions: parseRegions(readSetting(raw, SETTING_KEYS.regions)),
  };
}

export function serializeShippingSettings(input: ShippingMethodInput): Record<string, string> {
  const cost = input.cost === null || input.cost === undefined ? "" : String(input.cost).trim();
  const threshold =
    input.free_shipping_threshold === null || input.free_shipping_threshold === undefined
      ? ""
      : String(input.free_shipping_threshold).trim();
  const sort = Number(input.sort_order);
  return {
    title: input.name_fa.trim(),
    cost,
    [SETTING_KEYS.description]: (input.description ?? "").trim(),
    [SETTING_KEYS.estimatedDays]: (input.estimated_days ?? "").trim(),
    [SETTING_KEYS.freeThreshold]: threshold,
    [SETTING_KEYS.active]: input.active === false ? "0" : "1",
    [SETTING_KEYS.default]: input.default ? "1" : "0",
    [SETTING_KEYS.sort]: Number.isFinite(sort) && sort >= 0 ? String(Math.floor(sort)) : "0",
    [SETTING_KEYS.regions]: parseRegions(input.regions).join(","),
  };
}

export type CostQuote = {
  amount: number;
  free: boolean;
  requires_confirmation: boolean;
};

/**
 * Authoritative flat-rate calculation. An empty/invalid cost is treated as
 * "not configured" and must be confirmed manually rather than silently free.
 */
export function calculateShippingCost(
  settings: Pick<ShippingMethodSettings, "cost" | "free_shipping_threshold">,
  subtotal: number,
): CostQuote {
  const subtotalValue = Number.isFinite(subtotal) && subtotal > 0 ? subtotal : 0;
  const threshold = Number(settings.free_shipping_threshold);
  if (Number.isFinite(threshold) && threshold > 0 && subtotalValue >= threshold) {
    return { amount: 0, free: true, requires_confirmation: false };
  }

  const raw = String(settings.cost ?? "").trim();
  if (!raw) return { amount: 0, free: false, requires_confirmation: true };

  const amount = Number(raw);
  if (!Number.isFinite(amount) || amount < 0) {
    return { amount: 0, free: false, requires_confirmation: true };
  }
  return { amount, free: amount === 0, requires_confirmation: false };
}

export function normalizeRegion(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/\s+/g, " ");
}

/** A region entry may be a city name or a postcode prefix (optionally with *). */
export function regionMatches(region: string, address: { city?: string | null; postal_code?: string | null }): boolean {
  const needle = normalizeRegion(region).replace(/\*+$/, "");
  if (!needle) return false;
  const city = normalizeRegion(address.city ?? "");
  if (city && (city === needle || city.includes(needle))) return true;
  const postcode = String(address.postal_code ?? "").trim();
  if (postcode && postcode.startsWith(needle)) return true;
  return false;
}

export function methodServesAddress(
  method: Pick<ShippingMethodSettings, "regions">,
  address: { city?: string | null; postal_code?: string | null },
): boolean {
  if (method.regions.length === 0) return true;
  return method.regions.some((region) => regionMatches(region, address));
}