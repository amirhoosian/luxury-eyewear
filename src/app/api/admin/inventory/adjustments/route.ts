import { NextResponse } from "next/server";
import { backendErrorResponse, guardAdmin, jsonError } from "@/lib/admin/routes";
import { directusRequest } from "@/lib/directus/server";

/**
 * تنظیم موجودی — تنها مسیر مجاز تغییر موجودی (برای مالک و مدیر).
 * نوشتن مستقیم stock_quantity برای مدیر سیاست‌گذاری شده است و تغییرات
 * باید با دلیل در inventory_movements ثبت شوند.
 */
export async function POST(request: Request) {
  const guard = await guardAdmin(request);
  if (guard.error) return guard.error;
  const body = (await request.json().catch(() => null)) as {
    product_id?: number;
    variant_id?: number | null;
    quantity_change?: number;
    reason?: string;
  } | null;
  if (!body) return jsonError(400, "دادهٔ نامعتبر است.");
  const productId = Number(body.product_id);
  if (!Number.isInteger(productId) || productId <= 0) return jsonError(400, "شناسهٔ محصول نامعتبر است.");
  const change = Number(body.quantity_change);
  if (!Number.isInteger(change) || change === 0 || Math.abs(change) > 9999) {
    return jsonError(400, "تغییر موجودی باید عدد صحیح غیر صفر باشد.");
  }
  if (typeof body.reason !== "string" || !body.reason.trim()) return jsonError(400, "ذکر دلیل تغییر موجودی الزامی است.");
  try {
    // اکستنشن کلید یکتایی بین ۱۶ تا ۱۲۸ نویسه می‌خواهد؛ در سرور تولید می‌شود.
    const idempotencyKey = `admin-adjust-${crypto.randomUUID()}`;
    const response = await directusRequest<{ data: Record<string, unknown> }>(
      `/eyewear-commerce/inventory/adjustments?${new URLSearchParams({ idempotency_key: idempotencyKey }).toString()}`,
      {
        token: guard.ctx.token,
        method: "POST",
        body: {
          product_id: productId,
          variant_id: body.variant_id ?? null,
          quantity_change: change,
          reason: body.reason.trim(),
          idempotency_key: idempotencyKey,
        },
      },
    );
    return NextResponse.json({ data: response.data });
  } catch (error) {
    return backendErrorResponse(error);
  }
}
