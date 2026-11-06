import { NextResponse } from "next/server";
import { backendErrorResponse, guardAdmin, jsonError } from "@/lib/admin/routes";
import { directusRequest } from "@/lib/directus/server";
import { getAdminProduct, replaceProductImages, sanitizeProductPayload } from "@/lib/admin/queries";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(request: Request, context: RouteContext) {
  const guard = await guardAdmin(request);
  if (guard.error) return guard.error;
  const { id } = await context.params;
  try {
    const product = await getAdminProduct(guard.ctx.token, id);
    if (!product) return jsonError(404, "محصول پیدا نشد.");
    return NextResponse.json(product);
  } catch (error) {
    return backendErrorResponse(error);
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  const guard = await guardAdmin(request);
  if (guard.error) return guard.error;
  const { id } = await context.params;
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return jsonError(400, "دادهٔ نامعتبر است.");
  const { images, ...fields } = body as Record<string, unknown> & { images?: { image: string; alt_text_fa?: string | null; alt_text_en?: string | null }[] };
  const payload = sanitizeProductPayload(guard.ctx.role, fields);
  try {
    if (Object.keys(payload).length > 0) {
      await directusRequest(`/items/products/${encodeURIComponent(id)}`, {
        token: guard.ctx.token,
        method: "PATCH",
        body: payload,
      });
    }
    if (Array.isArray(images)) {
      await replaceProductImages(guard.ctx.token, Number(id), images);
    }
    const product = await getAdminProduct(guard.ctx.token, id);
    return NextResponse.json(product);
  } catch (error) {
    return backendErrorResponse(error);
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  const guard = await guardAdmin(request);
  if (guard.error) return guard.error;
  const { id } = await context.params;
  try {
    // حذف نرم: محصول بایگانی می‌شود تا سفارش‌های گذشته سالم بمانند.
    await directusRequest(`/items/products/${encodeURIComponent(id)}`, {
      token: guard.ctx.token,
      method: "PATCH",
      body: { status: "archived" },
    });
    return NextResponse.json({ archived: true });
  } catch (error) {
    return backendErrorResponse(error);
  }
}
