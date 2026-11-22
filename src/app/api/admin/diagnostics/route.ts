import { NextResponse } from "next/server";
import { guardAdmin } from "@/lib/admin/routes";
import { isWooCommerce } from "@/lib/woocommerce/env";
import { wcRequest } from "@/lib/woocommerce/client";
import { listShippingZones } from "@/lib/woocommerce/shipping";

type CheckStatus = "ok" | "warning" | "error";
type Check = { key: string; label: string; status: CheckStatus; detail: string };

function redact(text: string): string {
  return text
    .replace(/consumer_key=[^&\s]+/gi, "consumer_key=<redacted>")
    .replace(/consumer_secret=[^&\s]+/gi, "consumer_secret=<redacted>")
    .replace(/Bearer\s+[A-Za-z0-9._-]+/gi, "Bearer <redacted>");
}

function messageOf(error: unknown): string {
  return redact(error instanceof Error ? error.message : "خطای نامشخص");
}

/**
 * Admin-facing diagnostics. Read-only, no secrets, and never blocks the page:
 * each check is isolated so one failure does not hide the others.
 */
export async function GET(request: Request) {
  const guard = await guardAdmin(request);
  if (guard.error) return guard.error;

  if (!isWooCommerce()) {
    return NextResponse.json({
      backend: "directus",
      checks: [
        { key: "backend", label: "بک‌اند", status: "ok", detail: "Directus" },
        { key: "geocoding", label: "جستجوی نشانی", status: "warning", detail: "Nominatim (OSM) — بدون کلید؛ نیازمند رعایت محدودیت نرخ." },
      ],
    });
  }

  const checks: Check[] = [];
  const run = async (key: string, label: string, fn: () => Promise<string>) => {
    try {
      checks.push({ key, label, status: "ok", detail: await fn() });
    } catch (error) {
      checks.push({ key, label, status: "error", detail: messageOf(error) });
    }
  };

  await run("products", "محصولات", async () => {
    const rows = await wcRequest<unknown[]>("/products", { query: { per_page: 1 } });
    return Array.isArray(rows) ? `اتصال برقرار است؛ حداقل ${rows.length} محصول نمونه خوانده شد.` : "پاسخ نامعتبر";
  });

  await run("orders", "سفارش‌ها", async () => {
    const rows = await wcRequest<unknown[]>("/orders", { query: { per_page: 1 } });
    return Array.isArray(rows) ? `اتصال برقرار است؛ ${rows.length} سفارش نمونه خوانده شد.` : "پاسخ نامعتبر";
  });

  await run("shipping", "روش‌های ارسال", async () => {
    const zones = await listShippingZones();
    const methods = zones.flatMap((zone) => zone.methods);
    const active = methods.filter((method) => method.active).length;
    return `${zones.length} منطقه، ${methods.length} روش، ${active} فعال.`;
  });

  await run("payments", "درگاه‌های پرداخت", async () => {
    const rows = await wcRequest<{ id: string; enabled: boolean }[]>("/payment_gateways", { query: { per_page: 100 } });
    const enabled = Array.isArray(rows) ? rows.filter((gateway) => gateway.enabled) : [];
    return enabled.length > 0
      ? `فعال: ${enabled.map((gateway) => gateway.id).join("، ")}`
      : "هیچ درگاه پرداخت فعالی وجود ندارد؛ سفارش‌ها نمی‌توانند به‌صورت خودکار پرداخت شوند.";
  });

  await run("currency", "واحد پول", async () => {
    const rows = await wcRequest<{ id: string; value: string }[]>("/settings/general", { query: { per_page: 100 } });
    const currency = Array.isArray(rows) ? rows.find((row) => row.id === "woocommerce_currency")?.value : undefined;
    return currency ? `واحد پول فروشگاه: ${currency}` : "واحد پول فروشگاه تعیین نشده است.";
  });

  checks.push({
    key: "geocoding",
    label: "جستجوی نشانی",
    status: "warning",
    detail: "Nominatim (OpenStreetMap) — بدون کلید و رایگان؛ برای حجم بالا به سرویس تجاری با کلید نیاز است.",
  });
  checks.push({
    key: "map",
    label: "نقشه",
    status: "ok",
    detail: "Leaflet + OpenStreetMap — بدون کلید؛ تصاویر نقشه از سرورهای OSM بارگذاری می‌شوند.",
  });

  return NextResponse.json({ backend: "woocommerce", checks });
}