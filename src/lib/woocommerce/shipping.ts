import "server-only";

import { wcRequest, WcApiError } from "@/lib/woocommerce/client";
import { DEFAULT_SHIPPING_METHODS, DEFAULT_ZONE_NAME } from "@/lib/shipping/defaults";
import {
  parseShippingSettings,
  serializeShippingSettings,
  type RawWooSettings,
} from "@/lib/shipping/settings";
import type { ShippingMethod, ShippingMethodInput, ShippingZone } from "@/lib/shipping/types";
import { validateShippingMethodInput } from "@/lib/shipping/validation";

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
};
type WooLocation = { code: string; type: string };

function methodRateId(method: WooMethod): string {
  return `${method.method_id}:${method.id}`;
}

function mapMethod(method: WooMethod, zone: WooZone): ShippingMethod {
  const settings = parseShippingSettings(method.settings, {
    method_id: method.method_id,
    method_title: method.method_title,
  });
  const enabled = method.enabled !== false;
  return {
    id: method.id,
    zone_id: zone.id,
    zone_name: zone.id === 0 ? "سایر مناطق" : zone.name,
    method_id: method.method_id,
    name_fa: settings.title,
    name_en: settings.title,
    description: settings.description || method.method_description || null,
    cost: settings.cost,
    estimated_days: settings.estimated_days,
    free_shipping_threshold: settings.free_shipping_threshold,
    active: settings.active && enabled,
    is_default: settings.is_default,
    sort_order: settings.sort_order,
    regions: settings.regions,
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
  const [zones, fallbackMethods] = await Promise.all([getZones(), getZoneMethods(0)]);
  const result: ShippingZone[] = [];

  const fallback: WooZone = { id: 0, name: "سایر مناطق", order: 0 };
  result.push({
    id: 0,
    name: "سایر مناطق (پیش‌فرض)",
    order: 0,
    locations: [],
    methods: fallbackMethods.map((method) => mapMethod(method, fallback)),
  });

  for (const zone of zones) {
    // WooCommerce does not normally list zone 0, but guard against a backend
    // that does so the fallback zone is not duplicated.
    if (zone.id === 0) continue;
    const [methods, locations] = await Promise.all([getZoneMethods(zone.id), getZoneLocations(zone.id)]);
    result.push({
      id: zone.id,
      name: zone.name,
      order: zone.order ?? 0,
      locations: locations.map((location) => ({ code: location.code, type: location.type })),
      methods: methods.map((method) => mapMethod(method, zone)),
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

function settingsPayload(settings: Record<string, string>): Record<string, { value: string }> {
  return Object.fromEntries(Object.entries(settings).map(([key, value]) => [key, { value }]));
}

async function writeMethodSettings(
  zoneId: number,
  methodId: number,
  settings: Record<string, string>,
  enabled: boolean,
): Promise<void> {
  const payloadSettings = settingsPayload(settings);
  const body: Record<string, unknown> = { method_title: settings.title, settings: payloadSettings, enabled };
  try {
    await wcRequest(`/shipping/zones/${zoneId}/methods/${methodId}`, { method: "PUT", body });
  } catch (error) {
    // Older WooCommerce builds reject the non-core `enabled` field.
    if (error instanceof WcApiError && (error.status === 400 || error.code === "rest_invalid_param")) {
      await wcRequest(`/shipping/zones/${zoneId}/methods/${methodId}`, {
        method: "PUT",
        body: { settings: payloadSettings },
      });
      return;
    }
    throw error;
  }
}

async function clearOtherDefaults(zoneId: number, exceptMethodId?: number): Promise<void> {
  const methods = await getZoneMethods(zoneId);
  for (const method of methods) {
    if (exceptMethodId !== undefined && method.id === exceptMethodId) continue;
    const settings = parseShippingSettings(method.settings, {
      method_id: method.method_id,
      method_title: method.method_title,
    });
    if (!settings.is_default) continue;
    await writeMethodSettings(
      zoneId,
      method.id,
      { ...serializeShippingSettings({ ...methodToInput(method, zoneId), default: false }) },
      method.enabled !== false,
    );
  }
}

function methodToInput(method: WooMethod, zoneId: number): ShippingMethodInput {
  const settings = parseShippingSettings(method.settings, {
    method_id: method.method_id,
    method_title: method.method_title,
  });
  return {
    zone_id: zoneId,
    method_id: method.method_id,
    name_fa: settings.title,
    name_en: settings.title,
    description: settings.description || null,
    cost: settings.cost,
    free_shipping_threshold: settings.free_shipping_threshold,
    estimated_days: settings.estimated_days,
    active: settings.active && method.enabled !== false,
    default: settings.is_default,
    sort_order: settings.sort_order,
    regions: settings.regions,
  };
}

export async function createShippingMethod(input: unknown): Promise<{ id: number; zone_id: number }> {
  const value = assertValid(input);
  const zoneId = value.zone_id ?? 0;

  if (value.default) await clearOtherDefaults(zoneId);

  const settings = serializeShippingSettings(value);
  if (value.method_id === "free_shipping" && value.free_shipping_threshold) {
    settings.min_amount = String(value.free_shipping_threshold);
  }

  try {
    const created = await wcRequest<WooMethod>(`/shipping/zones/${zoneId}/methods`, {
      method: "POST",
      body: {
        method_id: value.method_id ?? "flat_rate",
        method_title: value.name_fa,
        settings: settingsPayload(settings),
      },
    });
    return { id: created.id, zone_id: zoneId };
  } catch (error) {
    if (error instanceof WcApiError) {
      throw new ShippingConfigError(error.status >= 400 ? error.status : 502, translateWcShippingError(error), "shipping_backend_error");
    }
    throw error;
  }
}

export async function updateShippingMethod(
  zoneId: number,
  methodId: number,
  patch: unknown,
): Promise<{ updated: boolean }> {
  const current = await getZoneMethod(zoneId, methodId);
  if (!current) throw new ShippingConfigError(404, "روش ارسال موردنظر یافت نشد.", "not_found");

  const record = patch && typeof patch === "object" ? (patch as Record<string, unknown>) : {};
  const base = methodToInput(current, zoneId);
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
  if (value.default) await clearOtherDefaults(zoneId, methodId);

  const settings = serializeShippingSettings(value);
  if (value.method_id === "free_shipping" && value.free_shipping_threshold) {
    settings.min_amount = String(value.free_shipping_threshold);
  }

  try {
    await writeMethodSettings(zoneId, methodId, settings, value.active !== false);
    return { updated: true };
  } catch (error) {
    if (error instanceof WcApiError) {
      throw new ShippingConfigError(error.status >= 400 ? error.status : 502, translateWcShippingError(error), "shipping_backend_error");
    }
    throw error;
  }
}

export async function deleteShippingMethod(zoneId: number, methodId: number): Promise<{ deleted: boolean }> {
  const current = await getZoneMethod(zoneId, methodId);
  if (!current) throw new ShippingConfigError(404, "روش ارسال موردنظر یافت نشد.", "not_found");

  const input = methodToInput(current, zoneId);
  if (input.default) {
    throw new ShippingConfigError(
      409,
      "روش ارسال پیش‌فرض قابل حذف نیست؛ ابتدا روش دیگری را پیش‌فرض کنید.",
      "default_method_protected",
    );
  }

  const methods = await getZoneMethods(zoneId);
  const activeCount = methods.filter((method) => {
    const parsed = parseShippingSettings(method.settings, {
      method_id: method.method_id,
      method_title: method.method_title,
    });
    return parsed.active && method.enabled !== false;
  }).length;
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
    return { deleted: true };
  } catch (error) {
    if (error instanceof WcApiError) {
      throw new ShippingConfigError(error.status >= 400 ? error.status : 502, translateWcShippingError(error), "shipping_backend_error");
    }
    throw error;
  }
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
  for (const method of DEFAULT_SHIPPING_METHODS) {
    try {
      await createShippingMethod({ ...method, zone_id: zoneId });
      names.push(method.name_fa);
    } catch (error) {
      if (error instanceof ShippingConfigError && error.status === 409) continue;
      throw error;
    }
  }
  return { created: names.length, skipped: false, zone_id: zoneId, names };
}

function translateWcShippingError(error: WcApiError): string {
  const message = error.message.toLowerCase();
  if (message.includes("zone") && message.includes("not found")) return "منطقهٔ ارسال موردنظر یافت نشد.";
  if (message.includes("method") && message.includes("not found")) return "روش ارسال موردنظر یافت نشد.";
  if (message.includes("invalid") && message.includes("setting")) return "تنظیمات روش ارسال معتبر نیست.";
  if (error.status === 401 || error.status === 403) return "دسترسی به تنظیمات ارسال مجاز نیست.";
  return "ذخیرهٔ تنظیمات ارسال در ووکامرس ناموفق بود. لطفاً دوباره تلاش کنید.";
}