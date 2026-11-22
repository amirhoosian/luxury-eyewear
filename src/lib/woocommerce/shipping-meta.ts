import "server-only";

import { wordpressInternalUrl } from "./env";

export type ShippingMetaEntry = {
  description?: string;
  estimated_days?: string | null;
  free_shipping_threshold?: string | null;
  regions?: string[];
  is_default?: boolean;
};

export type ShippingMetaMap = Record<string, ShippingMetaEntry>;

function adminKey(): string {
  return process.env.ONYX_JWT_SECRET?.trim() ?? "";
}

/**
 * Extended ONYX shipping metadata is stored in WordPress (single option) so we
 * do not duplicate WooCommerce settings or run a database migration. The
 * mu-plugin requires the same server-side ONYX_JWT_SECRET as the auth bridge.
 */
export async function getShippingMeta(): Promise<ShippingMetaMap> {
  const key = adminKey();
  if (!key) return {};
  try {
    const response = await fetch(`${wordpressInternalUrl()}/wp-json/onyx/v1/shipping-meta`, {
      headers: { Accept: "application/json", "X-Onyx-Admin-Key": key },
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) return {};
    const payload = (await response.json().catch(() => null)) as { meta?: unknown } | null;
    return payload?.meta && typeof payload.meta === "object" ? (payload.meta as ShippingMetaMap) : {};
  } catch {
    return {};
  }
}

export async function saveShippingMeta(meta: ShippingMetaMap): Promise<void> {
  const key = adminKey();
  if (!key) throw new Error("ONYX_JWT_SECRET تنظیم نشده است؛ ذخیرهٔ تنظیمات تکمیلی ارسال ممکن نیست.");
  const response = await fetch(`${wordpressInternalUrl()}/wp-json/onyx/v1/shipping-meta`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json", "X-Onyx-Admin-Key": key },
    body: JSON.stringify({ meta }),
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error("ذخیرهٔ تنظیمات تکمیلی ارسال ناموفق بود.");
}