import { NextResponse } from "next/server";
import { backendErrorResponse, guardAdmin, jsonError } from "@/lib/admin/routes";
import { isWooCommerce } from "@/lib/woocommerce/env";
import {
  archiveAdminProduct,
  getAdminProduct,
  resolveAdminProductImages,
  updateAdminProduct,
  type AdminActor,
  type WooProductImageInput,
  type WooProductInput,
} from "@/lib/woocommerce/admin/service";
import { getAdminProduct as getDirectusProduct, replaceProductImages, sanitizeProductPayload } from "@/lib/admin/queries";
import { directusRequest } from "@/lib/directus/server";

type RouteContext = { params: Promise<{ id: string }> };

function actor(ctx: { role: string; userId: string; email: string }): AdminActor {
  return { id: ctx.userId, email: ctx.email, role: ctx.role === "owner" ? "super_admin" : "manager" };
}

function buildSunglassesAttributes(body: Record<string, unknown>): WooProductInput["attributes"] {
  const map: [string, string][] = [
    ["frame_shape", "frame_shape"],
    ["frame_material", "frame_material"],
    ["frame_color", "frame_color"],
    ["lens_type", "lens_type"],
    ["lens_color", "lens_color"],
    ["uv_protection", "uv_protection"],
    ["target_audience", "gender"],
  ];
  const attributes: NonNullable<WooProductInput["attributes"]> = [];
  for (const [field, attrName] of map) {
    const value = body[field];
    if (typeof value === "string" && value.trim()) {
      attributes.push({ name: attrName, visible: true, variation: false, options: [value.trim()] });
    }
  }
  return attributes.length > 0 ? attributes : undefined;
}

export async function GET(request: Request, context: RouteContext) {
  const guard = await guardAdmin(request);
  if (guard.error) return guard.error;
  const { id } = await context.params;
  try {
    if (isWooCommerce()) {
      const product = await getAdminProduct(actor(guard.ctx), id);
      if (!product) return jsonError(404, "محصول پیدا نشد.");
      return NextResponse.json(product);
    }
    const product = await getDirectusProduct(guard.ctx.token, id);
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

  try {
    if (isWooCommerce()) {
      const input: Partial<WooProductInput> = {};
      if (typeof body.name_fa === "string") input.name = body.name_fa;
      if (typeof body.sku === "string") input.sku = body.sku;
      if (typeof body.slug === "string" && body.slug.trim()) input.slug = body.slug.trim();
      if (body.price !== undefined) input.regular_price = String(Number(body.price).toFixed(2));
      if (body.sale_price !== undefined) input.sale_price = body.sale_price ? String(Number(body.sale_price).toFixed(2)) : null;
      if (body.description_fa !== undefined) input.description = typeof body.description_fa === "string" ? body.description_fa : null;
      if (body.category_id !== undefined) input.categories = body.category_id ? [{ id: Number(body.category_id) }] : [];
      if (body.brand_id !== undefined) input.brands = body.brand_id ? [{ id: Number(body.brand_id) }] : [];
      if (body.status !== undefined) input.status = body.status === "published" ? "publish" : "draft";
      if (body.availability !== undefined) input.stock_status = body.availability === "out_of_stock" ? "outofstock" : body.availability === "preorder" ? "onbackorder" : "instock";
      if (body.is_featured !== undefined) input.featured = Boolean(body.is_featured);
      if (body.stock_quantity !== undefined) {
        input.manage_stock = true;
        input.stock_quantity = Number(body.stock_quantity);
      }
      const attrs = buildSunglassesAttributes(body);
      if (attrs) input.attributes = attrs;

      // Images are optional. A missing/malformed payload leaves the gallery
      // untouched; an empty array alone authorizes no deletion. Only explicit
      // removedImageIds (validated against the product) can remove images.
      if (Array.isArray(body.images)) {
        const removedImageIds = Array.isArray(body.removedImageIds)
          ? body.removedImageIds.filter((value): value is string => typeof value === "string")
          : [];
        const imageUpdate = await resolveAdminProductImages(id, body.images as WooProductImageInput[], removedImageIds);
        if (imageUpdate) input.images = imageUpdate;
      }
      if (Object.keys(input).length === 0) {
        return NextResponse.json(await getAdminProduct(actor(guard.ctx), id));
      }
      return NextResponse.json(await updateAdminProduct(actor(guard.ctx), id, input));
    }

    const {
      images,
      removedImageIds: rawRemovedImageIds,
      ...fields
    } = body as Record<string, unknown> & {
      images?: { image: string; alt_text_fa?: string | null; alt_text_en?: string | null }[];
      removedImageIds?: unknown;
    };
    const imagePayload = Array.isArray(images) ? images : undefined;
    const removedImageIds = Array.isArray(rawRemovedImageIds)
      ? rawRemovedImageIds.filter((value): value is string => typeof value === "string")
      : [];
    // An empty gallery with no explicit removals means "leave images alone".
    if (imagePayload && imagePayload.length === 0 && removedImageIds.length === 0) {
      delete fields.main_image;
    }
    const payload = sanitizeProductPayload(guard.ctx.role, fields);
    if (Object.keys(payload).length > 0) {
      await directusRequest(`/items/products/${encodeURIComponent(id)}`, { token: guard.ctx.token, method: "PATCH", body: payload });
    }
    if (imagePayload) {
      await replaceProductImages(guard.ctx.token, Number(id), imagePayload, removedImageIds);
    }
    return NextResponse.json(await getDirectusProduct(guard.ctx.token, id));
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
      // Soft-delete: send to trash (Woo default without force).
      await archiveAdminProduct(actor(guard.ctx), id);
      return NextResponse.json({ archived: true });
    }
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