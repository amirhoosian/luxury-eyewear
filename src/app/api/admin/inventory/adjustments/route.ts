import { NextResponse } from "next/server";
import { backendErrorResponse, guardAdmin, jsonError } from "@/lib/admin/routes";
import { isWooCommerce } from "@/lib/woocommerce/env";
import { adjustStock, getAdminProduct, type AdminActor } from "@/lib/woocommerce/admin/service";
import { directusRequest } from "@/lib/directus/server";

/**
 * تنظیم موجودی — تنها مسیر مجاز تغییر موجودی (برای مالک و مدیر).
 * WooCommerce: مقدار مطلق جدید را روی محصول اعمال می‌کند.
 * Directus: گذار از اکستنشن با دلیل و کلید idempotency.
 */

function actor(ctx: { role: string; userId: string; email: string }): AdminActor {
  return { id: ctx.userId, email: ctx.email, role: ctx.role === "owner" ? "super_admin" : "manager" };
}

export async function POST(request: Request) {
  const guard = await guardAdmin(request);
  if (guard.error) return guard.error;
  const body = (await request.json().catch(() => null)) as {
    product_id?: number;
    variant_id?: number | null;
    quantity_change?: number;
    quantity?: number;
    reason?: string;
  } | null;
  if (!body) return jsonError(400, "دادهٔ نامعتبر است.");
  const productId = Number(body.product_id);
  if (!Number.isInteger(productId) || productId <= 0) return jsonError(400, "شناسهٔ محصول نامعتبر است.");
  const change = Number(body.quantity_change ?? body.quantity);
  if (!Number.isInteger(change)) return jsonError(400, "مقدار موجودی باید عدد صحیح باشد.");
  if (typeof body.reason === "string" && !body.reason.trim()) return jsonError(400, "ذکر دلیل تغییر موجودی الزامی است.");

  try {
    if (isWooCommerce()) {
      const product = await getAdminProduct(actor(guard.ctx), String(productId));
      if (!product) return jsonError(404, "محصول پیدا نشد.");
      const next = Math.max(0, product.stock_quantity + change);
      await adjustStock(actor(guard.ctx), String(productId), next);
      return NextResponse.json({ data: { stock_quantity: next } });
    }

    if (change === 0 || Math.abs(change) > 9999) {
      return jsonError(400, "تغییر موجودی باید عدد صحیح غیر صفر باشد.");
    }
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
          reason: body.reason?.trim() ?? "",
          idempotency_key: idempotencyKey,
        },
      },
    );
    return NextResponse.json({ data: response.data });
  } catch (error) {
    return backendErrorResponse(error);
  }
}