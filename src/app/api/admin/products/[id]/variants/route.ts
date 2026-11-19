import { NextResponse } from "next/server";
import { backendErrorResponse, guardAdmin, jsonError } from "@/lib/admin/routes";
import { isWooCommerce } from "@/lib/woocommerce/env";
import { createVariation, type AdminActor, type WooVariationInput } from "@/lib/woocommerce/admin/service";
import { directusRequest } from "@/lib/directus/server";

type RouteContext = { params: Promise<{ id: string }> };

function actor(ctx: { role: string; userId: string; email: string }): AdminActor {
  return { id: ctx.userId, email: ctx.email, role: ctx.role === "owner" ? "super_admin" : "manager" };
}

/** افزودن گزینهٔ محصول (رنگ/سایز) با SKU و قیمت اختیاری. */
export async function POST(request: Request, context: RouteContext) {
  const guard = await guardAdmin(request);
  if (guard.error) return guard.error;
  const { id } = await context.params;
  const body = (await request.json().catch(() => null)) as {
    sku?: string;
    name_fa?: string;
    name_en?: string | null;
    price?: string | number | null;
    attributes?: Record<string, string>;
  } | null;
  if (!body) return jsonError(400, "دادهٔ نامعتبر است.");
  const sku = body.sku?.trim();
  if (!sku) return jsonError(400, "کد SKU گزینه الزامی است.");

  try {
    if (isWooCommerce()) {
      const input: WooVariationInput = { sku };
      if (body.price !== undefined && body.price !== null && body.price !== "") {
        input.regular_price = String(Number(body.price).toFixed(2));
      }
      return NextResponse.json(await createVariation(actor(guard.ctx), id, input));
    }

    const response = await directusRequest<{ data: { id: number } }>("/items/product_variants", {
      token: guard.ctx.token,
      method: "POST",
      body: {
        product_id: Number(id),
        sku,
        name_fa: body.name_fa?.trim() || null,
        name_en: body.name_en?.trim() || null,
        price: body.price !== undefined && body.price !== null && body.price !== "" ? Number(body.price).toFixed(2) : null,
        attributes: body.attributes && Object.keys(body.attributes).length > 0 ? body.attributes : null,
        stock_quantity: 0,
      },
    });
    return NextResponse.json({ id: response.data.id });
  } catch (error) {
    return backendErrorResponse(error);
  }
}