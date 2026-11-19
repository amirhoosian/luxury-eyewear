import { NextResponse } from "next/server";
import { backendErrorResponse, guardAdmin, jsonError } from "@/lib/admin/routes";
import { isWooCommerce } from "@/lib/woocommerce/env";
import { deleteTerm, updateTerm, type AdminActor } from "@/lib/woocommerce/admin/service";
import { directusRequest } from "@/lib/directus/server";

type RouteContext = { params: Promise<{ id: string }> };

function actor(ctx: { role: string; userId: string; email: string }): AdminActor {
  return { id: ctx.userId, email: ctx.email, role: ctx.role === "owner" ? "super_admin" : "manager" };
}

type PatchBody = {
  kind?: "category" | "brand";
  name_fa?: string;
  name_en?: string | null;
  slug?: string;
  status?: string;
};

export async function PATCH(request: Request, context: RouteContext) {
  const guard = await guardAdmin(request);
  if (guard.error) return guard.error;
  const { id } = await context.params;
  const body = (await request.json().catch(() => null)) as PatchBody | null;
  if (!body || (body.kind !== "category" && body.kind !== "brand")) {
    return jsonError(400, "نوع مورد مشخص نیست.");
  }
  if (typeof body.name_fa === "string" && body.name_fa.trim() === "") {
    return jsonError(400, "نام نمی‌تواند خالی باشد.");
  }
  try {
    if (isWooCommerce()) {
      if (typeof body.name_fa === "string" && body.name_fa.trim()) {
        await updateTerm(actor(guard.ctx), body.kind, Number(id), body.name_fa.trim());
      }
      return NextResponse.json({ updated: true });
    }

    const collection = body.kind === "category" ? "categories" : "brands";
    const payload: Record<string, unknown> = {};
    if (typeof body.name_fa === "string" && body.name_fa.trim()) payload.name_fa = body.name_fa.trim();
    if (body.name_en !== undefined) payload.name_en = body.name_en;
    if (typeof body.slug === "string" && body.slug.trim()) payload.slug = body.slug.trim();
    if (body.status === "published" || body.status === "draft") payload.status = body.status;
    if (Object.keys(payload).length === 0) return jsonError(400, "تغییری برای ذخیره وجود ندارد.");
    await directusRequest(`/items/${collection}/${encodeURIComponent(id)}`, {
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
  const url = new URL(request.url);
  const kind = url.searchParams.get("kind");
  if (kind !== "category" && kind !== "brand") return jsonError(400, "نوع مورد مشخص نیست.");

  try {
    if (isWooCommerce()) {
      // WooCommerce returns 409 if the term is still assigned; surface a friendly message.
      await deleteTerm(actor(guard.ctx), kind, Number(id));
      return NextResponse.json({ deleted: true });
    }

    const collection = kind === "category" ? "categories" : "brands";
    const foreignKey = kind === "category" ? "category_id" : "brand_id";
    const products = await directusRequest<{ data: Record<string, unknown>[] }>(
      `/items/products?filter[${foreignKey}][id][_eq]=${encodeURIComponent(id)}&fields=id&limit=1`,
      { token: guard.ctx.token },
    );
    if (products.data.length > 0) {
      return jsonError(409, "ابتدا محصولات این مورد را جابه‌جا کنید؛ حذف موردی که محصول دارد مجاز نیست.");
    }
    await directusRequest(`/items/${collection}/${encodeURIComponent(id)}`, {
      token: guard.ctx.token,
      method: "DELETE",
    });
    return NextResponse.json({ deleted: true });
  } catch (error) {
    return backendErrorResponse(error);
  }
}