import { NextResponse } from "next/server";
import { backendErrorResponse, guardAdmin, jsonError } from "@/lib/admin/routes";
import { isWooCommerce } from "@/lib/woocommerce/env";
import { directusRequest } from "@/lib/directus/server";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: RouteContext) {
  const guard = await guardAdmin(request);
  if (guard.error) return guard.error;
  const { id } = await context.params;

  if (isWooCommerce()) {
    // Shipping methods belong to zones; edit via wp-admin or the zone methods API.
    return jsonError(400, "ویرایش روش ارسال در ووکامرسس از طریق «مناطق ارسال» انجام می‌شود.");
  }

  const body = (await request.json().catch(() => null)) as {
    name_fa?: string;
    name_en?: string;
    cost?: string | number;
    estimated_days?: string | null;
    active?: boolean;
  } | null;
  if (!body) return jsonError(400, "دادهٔ نامعتبر است.");
  const payload: Record<string, unknown> = {};
  if (typeof body.name_fa === "string" && body.name_fa.trim()) payload.name_fa = body.name_fa.trim();
  if (typeof body.name_en === "string" && body.name_en.trim()) payload.name_en = body.name_en.trim();
  if (body.cost !== undefined) {
    const cost = Number(body.cost);
    if (!Number.isFinite(cost) || cost < 0) return jsonError(400, "هزینهٔ ارسال باید عددی نامنفی باشد.");
    payload.cost = cost.toFixed(2);
  }
  if (body.estimated_days !== undefined) payload.estimated_days = body.estimated_days;
  if (body.active !== undefined) payload.active = Boolean(body.active);
  if (Object.keys(payload).length === 0) return jsonError(400, "تغییری برای ذخیره وجود ندارد.");
  try {
    await directusRequest(`/items/shipping_methods/${encodeURIComponent(id)}`, {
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

  if (isWooCommerce()) {
    return jsonError(400, "حذف روش ارسال در ووکامرسس از طریق «مناطق ارسال» انجام می‌شود.");
  }

  try {
    await directusRequest(`/items/shipping_methods/${encodeURIComponent(id)}`, {
      token: guard.ctx.token,
      method: "DELETE",
    });
    return NextResponse.json({ deleted: true });
  } catch (error) {
    return backendErrorResponse(error);
  }
}
