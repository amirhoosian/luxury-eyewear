import { NextResponse } from "next/server";
import { backendErrorResponse, guardAdmin } from "@/lib/admin/routes";
import { isWooCommerce } from "@/lib/woocommerce/env";
import { directusRequest } from "@/lib/directus/server";

/**
 * روش‌های پرداخت — فقط برای نمایش در پنل.
 * WooCommerce: روش‌های پرداخت فعال از wc/v3 payment_gateways.
 * Directus: payment_methods.
 * جزئیات حساس (شماره کارت/حساب) هرگز بازنشر نمی‌شود.
 */
export async function GET(request: Request) {
  const guard = await guardAdmin(request);
  if (guard.error) return guard.error;
  try {
    if (isWooCommerce()) {
      const gateways = await fetch(
        `${process.env.WORDPRESS_URL_INTERNAL ?? "http://wordpress"}/wp-json/wc/v3/payment_gateways?consumer_key=${process.env.WC_CONSUMER_KEY ?? ""}&consumer_secret=${process.env.WC_CONSUMER_SECRET ?? ""}&per_page=100`,
        { cache: "no-store", signal: AbortSignal.timeout(15000) },
      ).then((response) => (response.ok ? response.json() : [])).catch(() => []);
      const methods = (gateways as { id: string; title: string; enabled: boolean; description?: string }[])
        .filter((gateway) => gateway.enabled)
        .map((gateway) => ({
          id: gateway.id,
          code: gateway.id,
          name_fa: gateway.title,
          name_en: gateway.title,
          payment_type: gateway.id,
          active: gateway.enabled,
        }));
      return NextResponse.json({ methods });
    }

    const response = await directusRequest<{ data: Record<string, unknown>[] }>(
      "/items/payment_methods?fields=id,code,name_fa,name_en,payment_type,active&sort=id&limit=-1",
      { token: guard.ctx.token },
    );
    return NextResponse.json({ methods: response.data });
  } catch (error) {
    return backendErrorResponse(error);
  }
}