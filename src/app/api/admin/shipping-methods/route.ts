import { NextResponse } from "next/server";
import { backendErrorResponse, guardAdmin, jsonError } from "@/lib/admin/routes";
import { isWooCommerce } from "@/lib/woocommerce/env";
import { createShippingMethod, listShippingZones } from "@/lib/woocommerce/shipping";
import { listShippingMethods as listDirectusShipping } from "@/lib/admin/queries";
import { directusRequest } from "@/lib/directus/server";

export async function GET(request: Request) {
  const guard = await guardAdmin(request);
  if (guard.error) return guard.error;
  try {
    if (isWooCommerce()) {
      const zones = await listShippingZones();
      return NextResponse.json({ zones, methods: zones.flatMap((zone) => zone.methods) });
    }
    return NextResponse.json({ zones: [], methods: await listDirectusShipping(guard.ctx.token) });
  } catch (error) {
    return backendErrorResponse(error);
  }
}

export async function POST(request: Request) {
  const guard = await guardAdmin(request);
  if (guard.error) return guard.error;
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return jsonError(400, "دادهٔ نامعتبر است.");

  try {
    if (isWooCommerce()) {
      const created = await createShippingMethod(body);
      return NextResponse.json(created, { status: 201 });
    }

    if (typeof body.code !== "string" || !body.code.trim()) return jsonError(400, "کد روش ارسال الزامی است.");
    if (typeof body.name_fa !== "string" || !body.name_fa.trim()) return jsonError(400, "نام فارسی روش ارسال الزامی است.");
    const cost = Number(body.cost);
    if (!Number.isFinite(cost) || cost < 0) return jsonError(400, "هزینهٔ ارسال باید عددی نامنفی باشد.");
    const response = await directusRequest<{ data: { id: number } }>("/items/shipping_methods", {
      token: guard.ctx.token,
      method: "POST",
      body: {
        code: body.code.trim(),
        name_fa: body.name_fa.trim(),
        name_en: (body.name_en as string | undefined)?.trim() || body.code.trim(),
        cost: cost.toFixed(2),
        estimated_days: body.estimated_days ?? null,
        active: body.active ?? true,
      },
    });
    return NextResponse.json({ id: response.data.id, zone_id: 0 }, { status: 201 });
  } catch (error) {
    return backendErrorResponse(error);
  }
}