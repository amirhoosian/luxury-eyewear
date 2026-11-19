import { NextResponse } from "next/server";
import { backendErrorResponse, guardAdmin, jsonError } from "@/lib/admin/routes";
import { isWooCommerce } from "@/lib/woocommerce/env";
import { deleteCoupon, updateCoupon, type AdminActor } from "@/lib/woocommerce/admin/service";
import { directusRequest } from "@/lib/directus/server";

type RouteContext = { params: Promise<{ id: string }> };

function actor(ctx: { role: string; userId: string; email: string }): AdminActor {
  return { id: ctx.userId, email: ctx.email, role: ctx.role === "owner" ? "super_admin" : "manager" };
}

type PatchBody = {
  value?: string | number;
  minimum_order_value?: string | number | null;
  starts_at?: string | null;
  expires_at?: string | null;
  usage_limit?: number | null;
  per_customer_limit?: number | null;
  active?: boolean;
};

export async function PATCH(request: Request, context: RouteContext) {
  const guard = await guardAdmin(request);
  if (guard.error) return guard.error;
  const { id } = await context.params;
  const body = (await request.json().catch(() => null)) as PatchBody | null;
  if (!body) return jsonError(400, "دادهٔ نامعتبر است.");

  try {
    if (isWooCommerce()) {
      const input: Parameters<typeof updateCoupon>[2] = {};
      if (body.value !== undefined) input.amount = String(Number(body.value).toFixed(2));
      if (body.minimum_order_value !== undefined) input.minimum_amount = body.minimum_order_value === null ? "0" : String(Number(body.minimum_order_value).toFixed(2));
      if (body.expires_at !== undefined) input.date_expires = body.expires_at;
      if (body.usage_limit !== undefined) input.usage_limit = body.usage_limit;
      if (body.per_customer_limit !== undefined) input.usage_limit_per_user = body.per_customer_limit;
      await updateCoupon(actor(guard.ctx), id, input);
      return NextResponse.json({ updated: true });
    }

    const payload: Record<string, unknown> = {};
    if (body.value !== undefined) {
      const value = Number(body.value);
      if (!Number.isFinite(value) || value <= 0) return jsonError(400, "مقدار تخفیف باید بزرگ‌تر از صفر باشد.");
      payload.value = value.toFixed(2);
    }
    if (body.minimum_order_value !== undefined) payload.minimum_order_value = body.minimum_order_value === null ? "0.00" : Number(body.minimum_order_value).toFixed(2);
    if (body.starts_at !== undefined) payload.starts_at = body.starts_at;
    if (body.expires_at !== undefined) payload.expires_at = body.expires_at;
    if (body.usage_limit !== undefined) payload.usage_limit = body.usage_limit;
    if (body.per_customer_limit !== undefined) payload.per_customer_limit = body.per_customer_limit;
    if (body.active !== undefined) payload.active = Boolean(body.active);
    if (Object.keys(payload).length === 0) return jsonError(400, "تغییری برای ذخیره وجود ندارد.");
    await directusRequest(`/items/discounts/${encodeURIComponent(id)}`, {
      token: guard.ctx.token,
      method: "PATCH",
      body: payload,
    });
    return NextResponse.json({ updated: true });
  } catch (error) {
    return backendErrorResponse(error);
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  const guard = await guardAdmin(request);
  if (guard.error) return guard.error;
  const { id } = await context.params;
  try {
    if (isWooCommerce()) {
      await deleteCoupon(actor(guard.ctx), id);
      return NextResponse.json({ deleted: true });
    }
    await directusRequest(`/items/discounts/${encodeURIComponent(id)}`, { token: guard.ctx.token, method: "DELETE" });
    return NextResponse.json({ deleted: true });
  } catch (error) {
    return backendErrorResponse(error);
  }
}