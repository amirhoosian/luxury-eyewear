import { NextResponse } from "next/server";
import { backendErrorResponse, guardAdmin, jsonError } from "@/lib/admin/routes";
import { isWooCommerce } from "@/lib/woocommerce/env";
import {
  createAdminProduct,
  listAdminProducts,
  type AdminActor,
  type WooProductInput,
} from "@/lib/woocommerce/admin/service";
import { listAdminProducts as listDirectusProducts, replaceProductImages, sanitizeProductPayload } from "@/lib/admin/queries";
import { directusRequest } from "@/lib/directus/server";

function actor(ctx: { role: string; userId: string; email: string }): AdminActor {
  return {
    id: ctx.userId,
    email: ctx.email,
    role: ctx.role === "owner" ? "super_admin" : "manager",
  };
}

export async function GET(request: Request) {
  const guard = await guardAdmin(request);
  if (guard.error) return guard.error;
  const url = new URL(request.url);
  const params = {
    page: Number(url.searchParams.get("page") ?? "1") || 1,
    perPage: Number(url.searchParams.get("perPage") ?? "20") || 20,
    query: url.searchParams.get("q") ?? undefined,
    status: url.searchParams.get("status") ?? undefined,
  };
  try {
    if (isWooCommerce()) {
      return NextResponse.json(await listAdminProducts(actor(guard.ctx), params));
    }
    return NextResponse.json(await listDirectusProducts(guard.ctx.token, params));
  } catch (error) {
    return backendErrorResponse(error);
  }
}

export async function POST(request: Request) {
  const guard = await guardAdmin(request);
  if (guard.error) return guard.error;
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body || typeof body.name_fa !== "string" || !body.name_fa.trim()) {
    return jsonError(400, "نام فارسی محصول الزامی است.");
  }
  if (typeof body.sku !== "string" || !body.sku.trim()) {
    return jsonError(400, "کد محصول (SKU) الزامی است.");
  }

  try {
    if (isWooCommerce()) {
      const input: WooProductInput = {
        name: String(body.name_fa).trim(),
        type: body.type === "variable" ? "variable" : "simple",
        status: body.status === "published" ? "publish" : "draft",
        sku: String(body.sku).trim(),
        regular_price: body.price ? String(Number(body.price).toFixed(2)) : "0",
        sale_price: body.sale_price ? String(Number(body.sale_price).toFixed(2)) : null,
        description: typeof body.description_fa === "string" ? body.description_fa : null,
        short_description: typeof body.description_en === "string" ? body.description_en : null,
        slug: typeof body.slug === "string" && body.slug.trim() ? body.slug.trim() : undefined,
        categories: body.category_id ? [{ id: Number(body.category_id) }] : undefined,
        brands: body.brand_id ? [{ id: Number(body.brand_id) }] : undefined,
        manage_stock: true,
        stock_status: body.availability === "out_of_stock" ? "outofstock" : "instock",
        featured: Boolean(body.is_featured),
        attributes: buildSunglassesAttributes(body),
      };
      // A new product's gallery is the set of images submitted at creation.
      if (Array.isArray(body.images)) {
        const images = body.images
          .map((value) => {
            const record = (value ?? {}) as { image?: unknown; alt_text_fa?: unknown };
            const id = Number(record.image);
            if (!Number.isInteger(id) || id <= 0) return null;
            const alt = typeof record.alt_text_fa === "string" ? record.alt_text_fa : undefined;
            return alt === undefined ? { id } : { id, alt };
          })
          .filter((image): image is { id: number; alt?: string } => image !== null);
        if (images.length > 0) input.images = images;
      }
      return NextResponse.json(await createAdminProduct(actor(guard.ctx), input));
    }

    const images = Array.isArray(body.images)
      ? (body.images as { image: string; alt_text_fa?: string | null; alt_text_en?: string | null }[])
      : undefined;
    const payload = sanitizeProductPayload(guard.ctx.role, body);
    if (typeof payload.slug !== "string" || !String(payload.slug).trim()) payload.slug = slugify(String(body.name_fa));
    const response = await directusRequest<{ data: { id: number } }>("/items/products", {
      token: guard.ctx.token,
      method: "POST",
      body: payload,
    });
    if (images && images.length > 0) {
      await replaceProductImages(guard.ctx.token, response.data.id, images, []);
    }
    return NextResponse.json({ id: response.data.id });
  } catch (error) {
    return backendErrorResponse(error);
  }
}

function slugify(value: string): string {
  const base = value
    .trim()
    .toLowerCase()
    .replace(/[\s_]+/g, "-")
    .replace(/[^\p{L}\p{N}-]+/gu, "")
    .replace(/-{2,}/g, "-")
    .replace(/^-|-$/g, "");
  return base || `product-${Date.now()}`;
}

/**
 * Map the admin form's flat sunglasses fields into WooCommerce attributes.
 * Uses the global attribute names (frame_shape, frame_material, ...) created by
 * the catalog seed; falls back to custom (non-global) attributes by name.
 */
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