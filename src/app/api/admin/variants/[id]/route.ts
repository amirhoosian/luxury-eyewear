import { NextResponse } from "next/server";
import { backendErrorResponse, guardAdmin, jsonError } from "@/lib/admin/routes";
import { isWooCommerce } from "@/lib/woocommerce/env";
import { directusRequest } from "@/lib/directus/server";

type RouteContext = { params: Promise<{ id: string }> };

type PatchBody = {
  sku?: string;
  name_fa?: string | null;
  name_en?: string | null;
  price?: string | number | null;
  attributes?: Record<string, string> | null;
};

/** ویرایش مشخصات گزینه؛ موجودی گزینه فقط با «تنظیم موجودی» تغییر می‌کند. */
export async function PATCH(request: Request, context: RouteContext) {
  const guard = await guardAdmin(request);
  if (guard.error) return guard.error;
  const { id } = await context.params;

  if (isWooCommerce()) {
    // WooCommerce variations are nested under their product. Editing by variation
    // id alone is not supported here; edit via the product's variations screen.
    return jsonError(400, "ویرایش گزینه در ووکامرسس از صفحهٔ محصول انجام می‌شود.");
  }

  const body = (await request.json().catch(() => null)) as PatchBody | null;
  if (!body) return jsonError(400, "دادهٔ نامعتبر است.");
  const payload: Record<string, unknown> = {};
  if (typeof body.sku === "string" && body.sku.trim()) payload.sku = body.sku.trim();
  if (body.name_fa !== undefined) payload.name_fa = body.name_fa;
  if (body.name_en !== undefined) payload.name_en = body.name_en;
  if (body.price !== undefined) payload.price = body.price === null || body.price === "" ? null : Number(body.price).toFixed(2);
  if (body.attributes !== undefined) payload.attributes = body.attributes;
  if (Object.keys(payload).length === 0) return jsonError(400, "تغییری برای ذخیره وجود ندارد.");
  try {
    await directusRequest(`/items/product_variants/${encodeURIComponent(id)}`, {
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
    return jsonError(400, "حذف گزینه در ووکامرسس از صفحهٔ محصول انجام می‌شود.");
  }

  try {
    await directusRequest(`/items/product_variants/${encodeURIComponent(id)}`, {
      token: guard.ctx.token,
      method: "DELETE",
    });
    return NextResponse.json({ deleted: true });
  } catch (error) {
    return backendErrorResponse(error);
  }
}