import { NextResponse } from "next/server";
import { backendErrorResponse, guardAdmin, jsonError } from "@/lib/admin/routes";
import { directusRequest } from "@/lib/directus/server";
import { listShippingMethods } from "@/lib/admin/queries";

export async function GET(request: Request) {
  const guard = await guardAdmin(request);
  if (guard.error) return guard.error;
  try {
    return NextResponse.json({ methods: await listShippingMethods(guard.ctx.token) });
  } catch (error) {
    return backendErrorResponse(error);
  }
}

export async function POST(request: Request) {
  const guard = await guardAdmin(request);
  if (guard.error) return guard.error;
  const body = (await request.json().catch(() => null)) as {
    code?: string;
    name_fa?: string;
    name_en?: string;
    cost?: string | number;
    estimated_days?: string | null;
    active?: boolean;
  } | null;
  if (!body) return jsonError(400, "دادهٔ نامعتبر است.");
  if (typeof body.code !== "string" || !body.code.trim()) return jsonError(400, "کد روش ارسال الزامی است.");
  if (typeof body.name_fa !== "string" || !body.name_fa.trim()) return jsonError(400, "نام فارسی روش ارسال الزامی است.");
  const cost = Number(body.cost);
  if (!Number.isFinite(cost) || cost < 0) return jsonError(400, "هزینهٔ ارسال باید عددی نامنفی باشد.");
  try {
    const response = await directusRequest<{ data: { id: number } }>("/items/shipping_methods", {
      token: guard.ctx.token,
      method: "POST",
      body: {
        code: body.code.trim(),
        name_fa: body.name_fa.trim(),
        name_en: body.name_en?.trim() || body.code.trim(),
        cost: cost.toFixed(2),
        estimated_days: body.estimated_days ?? null,
        active: body.active ?? true,
      },
    });
    return NextResponse.json({ id: response.data.id });
  } catch (error) {
    return backendErrorResponse(error);
  }
}
