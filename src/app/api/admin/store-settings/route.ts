import { NextResponse } from "next/server";
import { backendErrorResponse, guardAdmin, jsonError } from "@/lib/admin/routes";
import { isWooCommerce } from "@/lib/woocommerce/env";
import { getStoreSettings as getWooSettings, updateStoreSettings, type AdminActor } from "@/lib/woocommerce/admin/service";
import { directusRequest } from "@/lib/directus/server";

/**
 * تنظیمات فروشگاه (کلید/مقدار) — فقط مالک.
 * WooCommerce: تنظیمات عمومی (آدرس/تماس/ارز) از wc/v3 settings.
 * Directus: store_settings.
 */

const SETTING_KEYS = ["store_contact_email", "store_contact_phone", "store_address", "store_support_hours"] as const;

type SettingRow = { key: string; value: unknown };

function actor(ctx: { role: string; userId: string; email: string }): AdminActor {
  return { id: ctx.userId, email: ctx.email, role: ctx.role === "owner" ? "super_admin" : "manager" };
}

export async function GET(request: Request) {
  const guard = await guardAdmin(request, { ownerOnly: true });
  if (guard.error) return guard.error;
  try {
    if (isWooCommerce()) {
      return NextResponse.json({ settings: await getWooSettings(actor(guard.ctx)) });
    }
    const response = await directusRequest<{ data: SettingRow[] }>(
      `/items/store_settings?fields=key,value&limit=-1`,
      { token: guard.ctx.token },
    );
    return NextResponse.json({ settings: response.data });
  } catch (error) {
    return backendErrorResponse(error);
  }
}

export async function PATCH(request: Request) {
  const guard = await guardAdmin(request, { ownerOnly: true });
  if (guard.error) return guard.error;
  const body = (await request.json().catch(() => null)) as { settings?: Record<string, string> } | null;
  const settings = body?.settings;
  if (!settings || typeof settings !== "object") return jsonError(400, "دادهٔ نامعتبر است.");

  try {
    if (isWooCommerce()) {
      await updateStoreSettings(actor(guard.ctx), settings);
      return NextResponse.json({ updated: true });
    }

    for (const [key, value] of Object.entries(settings)) {
      if (!(SETTING_KEYS as readonly string[]).includes(key)) continue;
      const existing = await directusRequest<{ data: (SettingRow & { id: number })[] }>(
        `/items/store_settings?filter[key][_eq]=${encodeURIComponent(key)}&fields=id,key,value&limit=1`,
        { token: guard.ctx.token },
      );
      if (existing.data[0]) {
        await directusRequest(`/items/store_settings/${existing.data[0].id}`, {
          token: guard.ctx.token,
          method: "PATCH",
          body: { value },
        });
      } else {
        await directusRequest("/items/store_settings", {
          token: guard.ctx.token,
          method: "POST",
          body: { key, value },
        });
      }
    }
    return NextResponse.json({ updated: true });
  } catch (error) {
    return backendErrorResponse(error);
  }
}