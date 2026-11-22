import { NextResponse } from "next/server";
import { backendErrorResponse, guardAdmin, jsonError } from "@/lib/admin/routes";
import { isWooCommerce } from "@/lib/woocommerce/env";
import { deleteShippingMethod, updateShippingMethod } from "@/lib/woocommerce/shipping";
import { directusRequest } from "@/lib/directus/server";

type RouteContext = { params: Promise<{ id: string }> };

function parseZoneId(request: Request, body?: Record<string, unknown>): number | null {
  const raw = body?.zone_id ?? new URL(request.url).searchParams.get("zone_id");
  if (raw === undefined || raw === null || raw === "") return null;
  const value = Number(raw);
  return Number.isFinite(value) && value >= 0 ? Math.floor(value) : null;
}

export async function PATCH(request: Request, context: RouteContext) {
  const guard = await guardAdmin(request);
  if (guard.error) return guard.error;
  const { id } = await context.params;
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return jsonError(400, "دادهٔ نامعتبر است.");

  if (isWooCommerce()) {
    const zoneId = parseZoneId(request, body);
    if (zoneId === null) return jsonError(400, "شناسهٔ منطقهٔ ارسال الزامی است.");
    const methodId = Number(id);
    if (!Number.isFinite(methodId)) return jsonError(400, "شناسهٔ روش ارسال نامعتبر است.");
    try {
      return NextResponse.json(await updateShippingMethod(zoneId, methodId, body));
    } catch (error) {
      return backendErrorResponse(error);
    }
  }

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
    const zoneId = parseZoneId(request);
    if (zoneId === null) return jsonError(400, "شناسهٔ منطقهٔ ارسال الزامی است.");
    const methodId = Number(id);
    if (!Number.isFinite(methodId)) return jsonError(400, "شناسهٔ روش ارسال نامعتبر است.");
    try {
      return NextResponse.json(await deleteShippingMethod(zoneId, methodId));
    } catch (error) {
      return backendErrorResponse(error);
    }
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