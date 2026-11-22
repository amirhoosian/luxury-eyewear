import "server-only";

import { wcRequest, WcApiError } from "@/lib/woocommerce/client";
import { DEFAULT_SHIPPING_METHODS, DEFAULT_ZONE_NAME } from "@/lib/shipping/defaults";
import {
  parseRegions,
  parseShippingSettings,
  serializeShippingSettings,
  type RawWooSettings,
} from "@/lib/shipping/settings";
import type { ShippingMethod, ShippingMethodInput, ShippingZone } from "@/lib/shipping/types";
import { validateShippingMethodInput } from "@/lib/shipping/validation";
import { getShippingMeta, saveShippingMeta, type ShippingMetaMap } from "./shipping-meta";

export class ShippingConfigError extends Error {
  readonly status: number;
  readonly code: string;
  constructor(status: number, message: string, code = "shipping_config_error") {
    super(message);
    this.name = "ShippingConfigError";
    this.status = status;
    this.code = code;
  }
}

type WooZone = { id: number; name: string; order?: number };
type WooMethod = {
  id: number;
  method_id: string;
  method_title: string;
  method_description?: string;
  settings?: RawWooSettings;
  enabled?: boolean;
  order?: number;
};
type WooLocation = { code: string; type: string };

function methodRateId(method: WooMethod): string {
  return `${method.method_id}:${method.id}`;
}

function mapMethod(method: WooMethod, zone: WooZone, meta: ShippingMetaMap): ShippingMethod {
  const settings = parseShippingSettings(method.settings, {
    method_id: method.method_id,
    method_title: method.method_title,
  });
  const entry = meta[String(method.id)];
  const enabled = method.enabled !== false;
  const sort = typeof method.order === "number" ? method.order : settings.sort_order;
  return {
    id: method.id,
    zone_id: zone.id,
    zone_name: zone.id === 0 ? "سایر مناطق" : zone.name,
    method_id: method.method_id,
    name_fa: settings.title || method.method_title,
    name_en: settings.title || method.method_title,
    description: entry?.description || method.method_description || null,
    cost: settings.cost,
    estimated_days: entry?.estimated_days ?? settings.estimated_days,
    free_shipping_threshold: entry?.free_shipping_threshold ?? settings.free_shipping_threshold,
    active: enabled,
    is_default: entry?.is_default ?? false,
    sort_order: sort,
    regions: entry?.regions ?? [],
    rate_id: methodRateId(method),
    available: true,
  };
}

async function getZones(): Promise<WooZone[]> {
  try {
    return await wcRequest<WooZone[]>("/shipping/zones", { query: { per_page: 100 }, revalidate: 0 });
  } catch {
    return [];
  }
}

async function getZoneMethods(zoneId: number): Promise<WooMethod[]> {
  try {
    return await wcRequest<WooMethod[]>(`/shipping/zones/${zoneId}/methods`, {
      query: { per_page: 100 },
      revalidate: 0,
    });
  } catch {
    return [];
  }
}

async function getZoneLocations(zoneId: number): Promise<WooLocation[]> {
  if (zoneId === 0) return [];
  try {
    return await wcRequest<WooLocation[]>(`/shipping/zones/${zoneId}/locations`, {
      query: { per_page: 100 },
      revalidate: 0,
    });
  } catch {
    return [];
  }
}

async function getZoneMethod(zoneId: number, methodId: number): Promise<WooMethod | null> {
  const methods = await getZoneMethods(zoneId);
  return methods.find((method) => method.id === methodId) ?? null;
}

/** List every configured zone (including the fallback zone 0) with methods. */
export async function listShippingZones(): Promise<ShippingZone[]> {
  const [zones, fallbackMethods, meta] = await Promise.all([
    getZones(),
    getZoneMethods(0),
    getShippingMeta(),
  ]);
  const result: ShippingZone[] = [];

  const fallback: WooZone = { id: 0, name: "سایر مناطق", order: 0 };
  result.push({
    id: 0,
    name: "سایر مناطق (پیش‌فرض)",
    order: 0,
    locations: [],
    methods: fallbackMethods.map((method) => mapMethod(method, fallback, meta)),
  });

  for (const zone of zones) {
    if (zone.id === 0) continue;
    const [methods, locations] = await Promise.all([getZoneMethods(zone.id), getZoneLocations(zone.id)]);
    result.push({
      id: zone.id,
      name: zone.name,
      order: zone.order ?? 0,
      locations: locations.map((location) => ({ code: location.code, type: location.type })),
      methods: methods.map((method) => mapMethod(method, zone, meta)),
    });
  }

  return result;
}

export async function listShippingMethods(): Promise<ShippingMethod[]> {
  const zones = await listShippingZones();
  return zones.flatMap((zone) => zone.methods);
}

function assertValid(input: unknown): ShippingMethodInput {
  const result = validateShippingMethodInput(input);
  if (!result.ok) {
    const message = Object.values(result.errors).find(Boolean) ?? "اطلاعات روش ارسال معتبر نیست.";
    throw new ShippingConfigError(400, message, "validation_error");
  }
  return result.value;
}

/** WooCommerce expects flat scalar values in the `settings` request object. */
function settingsPayload(settings: Record<string, string>): Record<string, string> {
  return settings;
}

async function writeMethodSettings(
  zoneId: number,
  methodId: number,
  settings: Record<string, string>,
  enabled: boolean,
  order?: number,
): Promise<void> {
  const body: Record<string, unknown> = {
    method_title: settings.title,
    settings: settingsPayload(settings),
    enabled,
  };
  if (typeof order === "number" && Number.isFinite(order)) body.order = Math.max(0, Math.floor(order));
  try {
    await wcRequest(`/shipping/zones/${zoneId}/methods/${methodId}`, { method: "PUT", body });
  } catch (error) {
    // Older WooCommerce builds reject the non-core `enabled`/`order` fields.
    if (error instanceof WcApiError && (error.status === 400 || error.code === "rest_invalid_param")) {
      await wcRequest(`/shipping/zones/${zoneId}/methods/${methodId}`, {
        method: "PUT",
        body: { settings: settingsPayload(settings) },
      });
      return;
    }
    throw error;
  }
}

function metaEntry(input: ShippingMethodInput) {
  return {
    description: input.description ?? "",
    estimated_days: input.estimated_days ?? "",
    free_shipping_threshold:
      input.free_shipping_threshold === null || input.free_shipping_threshold === undefined
        ? ""
        : String(input.free_shipping_threshold),
    regions: parseRegions(input.regions ?? []),
    is_default: Boolean(input.default),
  };
}

async function clearOtherMetaDefaults(meta: ShippingMetaMap, exceptId?: number): Promise<ShippingMetaMap> {
  const next: ShippingMetaMap = {};
  for (const [id, entry] of Object.entries(meta)) {
    next[id] = { ...entry, is_default: exceptId !== undefined && Number(id) === exceptId ? entry.is_default : false };
  }
  return next;
}

function methodToInput(method: WooMethod, zoneId: number, meta: ShippingMetaMap): ShippingMethodInput {
  const settings = parseShippingSettings(method.settings, {
    method_id: method.method_id,
    method_title: method.method_title,
  });
  const entry = meta[String(method.id)];
  const sort = typeof method.order === "number" ? method.order : settings.sort_order;
  return {
    zone_id: zoneId,
    method_id: method.method_id,
    name_fa: settings.title || method.method_title,
    name_en: settings.title || method.method_title,
    description: entry?.description || null,
    cost: settings.cost,
    free_shipping_threshold: entry?.free_shipping_threshold ?? settings.free_shipping_threshold,
    estimated_days: entry?.estimated_days ?? settings.estimated_days,
    active: method.enabled !== false,
    default: entry?.is_default ?? false,
    sort_order: sort,
    regions: entry?.regions ?? [],
  };
}

function coreSettings(value: ShippingMethodInput): Record<string, string> {
  const settings = serializeShippingSettings(value);
  // WooCommerce ignores unknown `onyx_*` keys; keep the payload minimal and
  // let the ONYX metadata option own the extension fields.
  return {
    title: settings.title,
    cost: settings.cost,
  };
}

export async function createShippingMethod(
  input: unknown,
): Promise<{ id: number; zone_id: number; warning?: string }> {
  const value = assertValid(input);
  const zoneId = value.zone_id ?? 0;
  const metaBefore = await getShippingMeta();
  const meta = value.default ? await clearOtherMetaDefaults(metaBefore) : metaBefore;

  const settings = coreSettings(value);
  if (value.method_id === "free_shipping" && value.free_shipping_threshold) {
    settings.min_amount = String(value.free_shipping_threshold);
  }

  let created: WooMethod;
  try {
    created = await wcRequest<WooMethod>(`/shipping/zones/${zoneId}/methods`, {
      method: "POST",
      body: {
        method_id: value.method_id ?? "flat_rate",
        method_title: value.name_fa,
        settings,
        order: value.sort_order ?? 0,
      },
    });
  } catch (error) {
    if (error instanceof WcApiError) {
      throw new ShippingConfigError(error.status >= 400 ? error.status : 502, translateWcShippingError(error), "shipping_backend_error");
    }
    throw error;
  }

  let warning: string | undefined;
  try {
    await saveShippingMeta({ ...meta, [String(created.id)]: metaEntry(value) });
  } catch {
    warning = "روش ارسال ایجاد شد، اما تنظیمات تکمیلی (توضیح/زمان/شهرها) ذخیره نشد.";
  }
  return { id: created.id, zone_id: zoneId, ...(warning ? { warning } : {}) };
}

export async function updateShippingMethod(
  zoneId: number,
  methodId: number,
  patch: unknown,
): Promise<{ updated: boolean; warning?: string }> {
  const current = await getZoneMethod(zoneId, methodId);
  if (!current) throw new ShippingConfigError(404, "روش ارسال موردنظر یافت نشد.", "not_found");

  const record = patch && typeof patch === "object" ? (patch as Record<string, unknown>) : {};
  const metaBefore = await getShippingMeta();
  const base = methodToInput(current, zoneId, metaBefore);
  const merged: ShippingMethodInput = {
    ...base,
    ...(typeof record.name_fa === "string" ? { name_fa: record.name_fa } : {}),
    ...(typeof record.name_en === "string" ? { name_en: record.name_en } : {}),
    ...(record.description !== undefined ? { description: record.description as string | null } : {}),
    ...(record.cost !== undefined ? { cost: record.cost as string | number } : {}),
    ...(record.free_shipping_threshold !== undefined
      ? { free_shipping_threshold: record.free_shipping_threshold as string | number | null }
      : {}),
    ...(record.estimated_days !== undefined ? { estimated_days: record.estimated_days as string | null } : {}),
    ...(record.active !== undefined ? { active: record.active !== false } : {}),
    ...(record.default !== undefined ? { default: record.default === true } : {}),
    ...(record.sort_order !== undefined ? { sort_order: record.sort_order as number | null } : {}),
    ...(record.regions !== undefined ? { regions: record.regions as string[] | string | null } : {}),
    zone_id: zoneId,
    method_id: current.method_id,
  };

  const value = assertValid(merged);
  const meta = value.default ? await clearOtherMetaDefaults(metaBefore, methodId) : metaBefore;

  try {
    await writeMethodSettings(zoneId, methodId, coreSettings(value), value.active !== false, value.sort_order ?? undefined);
  } catch (error) {
    if (error instanceof WcApiError) {
      throw new ShippingConfigError(error.status >= 400 ? error.status : 502, translateWcShippingError(error), "shipping_backend_error");
    }
    throw error;
  }

  let warning: string | undefined;
  try {
    await saveShippingMeta({ ...meta, [String(methodId)]: metaEntry(value) });
  } catch {
    warning = "تنظیمات اصلی ذخیره شد، اما تنظیمات تکمیلی ارسال ذخیره نشد.";
  }
  return { updated: true, ...(warning ? { warning } : {}) };
}

export async function deleteShippingMethod(
  zoneId: number,
  methodId: number,
): Promise<{ deleted: boolean; warning?: string }> {
  const current = await getZoneMethod(zoneId, methodId);
  if (!current) throw new ShippingConfigError(404, "روش ارسال موردنظر یافت نشد.", "not_found");

  const meta = await getShippingMeta();
  const input = methodToInput(current, zoneId, meta);
  if (input.default) {
    throw new ShippingConfigError(
      409,
      "روش ارسال پیش‌فرض قابل حذف نیست؛ ابتدا روش دیگری را پیش‌فرض کنید.",
      "default_method_protected",
    );
  }

  const methods = await getZoneMethods(zoneId);
  const activeCount = methods.filter((method) => method.enabled !== false).length;
  if (input.active && activeCount <= 1) {
    throw new ShippingConfigError(
      409,
      "این تنها روش ارسال فعال است؛ پیش از حذف، روش دیگری را فعال کنید.",
      "last_active_method",
    );
  }

  try {
    await wcRequest(`/shipping/zones/${zoneId}/methods/${methodId}`, {
      method: "DELETE",
      query: { force: true },
    });
  } catch (error) {
    if (error instanceof WcApiError) {
      throw new ShippingConfigError(error.status >= 400 ? error.status : 502, translateWcShippingError(error), "shipping_backend_error");
    }
    throw error;
  }

  let warning: string | undefined;
  try {
    const next = { ...meta };
    delete next[String(methodId)];
    await saveShippingMeta(next);
  } catch {
    warning = "روش ارسال حذف شد، اما تنظیمات تکمیلی آن پاک نشد.";
  }
  return { deleted: true, ...(warning ? { warning } : {}) };
}

/**
 * Create the default postal/courier methods once, in a sensible zone.
 * Explicitly invoked by an administrator; never called implicitly on page load.
 */
export async function seedDefaultShippingMethods(): Promise<{
  created: number;
  skipped: boolean;
  zone_id: number;
  names: string[];
  warning?: string;
}> {
  const existing = await listShippingMethods();
  if (existing.length > 0) {
    return { created: 0, skipped: true, zone_id: existing[0]?.zone_id ?? 0, names: [] };
  }

  let zoneId = 0;
  const zones = await getZones();
  const realZone = zones.find((zone) => zone.id !== 0);
  if (realZone) {
    zoneId = realZone.id;
  } else {
    try {
      const createdZone = await wcRequest<WooZone>("/shipping/zones", {
        method: "POST",
        body: { name: DEFAULT_ZONE_NAME, order: 1 },
      });
      zoneId = createdZone.id;
      await wcRequest(`/shipping/zones/${zoneId}/locations`, {
        method: "POST",
        body: { code: "IR", type: "country" },
      }).catch(() => undefined);
    } catch {
      zoneId = 0;
    }
  }

  const names: string[] = [];
  let warning: string | undefined;
  for (const method of DEFAULT_SHIPPING_METHODS) {
    try {
      const result = await createShippingMethod({ ...method, zone_id: zoneId });
      if (result.warning) warning = result.warning;
      names.push(method.name_fa);
    } catch (error) {
      if (error instanceof ShippingConfigError && error.status === 409) continue;
      throw error;
    }
  }
  return { created: names.length, skipped: false, zone_id: zoneId, names, ...(warning ? { warning } : {}) };
}

function translateWcShippingError(error: WcApiError): string {
  const message = error.message.toLowerCase();
  if (message.includes("zone") && message.includes("not found")) return "منطقهٔ ارسال موردنظر یافت نشد.";
  if (message.includes("method") && message.includes("not found")) return "روش ارسال موردنظر یافت نشد.";
  if (message.includes("invalid") && message.includes("setting")) return "تنظیمات روش ارسال معتبر نیست.";
  if (error.status === 401 || error.status === 403) return "دسترسی به تنظیمات ارسال مجاز نیست.";
  return "ذخیرهٔ تنظیمات ارسال در ووکامرس ناموفق بود. لطفاً دوباره تلاش کنید.";
}