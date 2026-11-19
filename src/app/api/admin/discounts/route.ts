import { NextResponse } from "next/server";
import { backendErrorResponse, guardAdmin, jsonError } from "@/lib/admin/routes";
import { isWooCommerce } from "@/lib/woocommerce/env";
import { createCoupon, listCoupons, type AdminActor, type WooCouponInput } from "@/lib/woocommerce/admin/service";
import { listDiscounts as listDirectusDiscounts } from "@/lib/admin/queries";
import { directusRequest } from "@/lib/directus/server";

function actor(ctx: { role: string; userId: string; email: string }): AdminActor {
  return { id: ctx.userId, email: ctx.email, role: ctx.role === "owner" ? "super_admin" : "manager" };
}

export async function GET(request: Request) {
  const guard = await guardAdmin(request);
  if (guard.error) return guard.error;
  try {
    if (isWooCommerce()) {
      return NextResponse.json({ discounts: await listCoupons(actor(guard.ctx)) });
    }
    return NextResponse.json({ discounts: await listDirectusDiscounts(guard.ctx.token) });
  } catch (error) {
    return backendErrorResponse(error);
  }
}

type CreateBody = {
  code?: string;
  discount_type?: string;
  value?: string | number;
  minimum_order_value?: string | number;
  starts_at?: string | null;
  expires_at?: string | null;
  usage_limit?: number | null;
  per_customer_limit?: number | null;
  active?: boolean;
};

function normalize(body: CreateBody, forCreate: boolean): Record<string, unknown> | string {
  const type = body.discount_type === "percentage" ? "percentage" : body.discount_type === "fixed" ? "fixed" : null;
  if (!type) return "نوع تخفیف باید درصدی یا مبلغ ثابت باشد.";
  const value = Number(body.value);
  if (!Number.isFinite(value) || value <= 0) return "مقدار تخفیف باید عددی بزرگ‌تر از صفر باشد.";
  if (type === "percentage" && value > 100) return "درصد تخفیف نمی‌تواند بیش از ۱۰۰ باشد.";

  const payload: Record<string, unknown> = { discount_type: type, value: value.toFixed(2) };
  if (forCreate && typeof body.code === "string" && body.code.trim()) payload.code = body.code.trim().toUpperCase();
  if (body.minimum_order_value !== undefined && body.minimum_order_value !== null && Number(body.minimum_order_value) >= 0) {
    payload.minimum_order_value = Number(body.minimum_order_value).toFixed(2);
  }
  if (body.starts_at) payload.starts_at = body.starts_at;
  if (body.expires_at) payload.expires_at = body.expires_at;
  if (body.usage_limit !== undefined) payload.usage_limit = body.usage_limit === null ? null : Number(body.usage_limit);
  if (body.per_customer_limit !== undefined) payload.per_customer_limit = body.per_customer_limit === null ? null : Number(body.per_customer_limit);
  if (body.active !== undefined) payload.active = Boolean(body.active);
  return payload;
}

export async function POST(request: Request) {
  const guard = await guardAdmin(request);
  if (guard.error) return guard.error;
  const body = (await request.json().catch(() => null)) as CreateBody | null;
  if (!body) return jsonError(400, "دادهٔ نامعتبر است.");
  if (typeof body.code !== "string" || !body.code.trim()) return jsonError(400, "کد تخفیف الزامی است.");
  const normalized = normalize(body, true);
  if (typeof normalized === "string") return jsonError(400, normalized);

  try {
    if (isWooCommerce()) {
      const input: WooCouponInput = {
        code: String(body.code).trim().toUpperCase(),
        discount_type: body.discount_type === "percentage" ? "percent" : "fixed_cart",
        amount: String(Number(body.value).toFixed(2)),
        date_expires: body.expires_at ?? null,
        usage_limit: body.usage_limit === undefined ? null : Number(body.usage_limit),
        usage_limit_per_user: body.per_customer_limit === undefined ? null : Number(body.per_customer_limit),
        minimum_amount: body.minimum_order_value !== undefined ? String(Number(body.minimum_order_value).toFixed(2)) : undefined,
      };
      return NextResponse.json(await createCoupon(actor(guard.ctx), input));
    }

    const response = await directusRequest<{ data: { id: number } }>("/items/discounts", {
      token: guard.ctx.token,
      method: "POST",
      body: { ...normalized, usage_count: 0, active: body.active ?? true },
    });
    return NextResponse.json({ id: response.data.id });
  } catch (error) {
    return backendErrorResponse(error);
  }
}