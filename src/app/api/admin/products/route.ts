import { NextResponse } from "next/server";
import { backendErrorResponse, guardAdmin, jsonError } from "@/lib/admin/routes";
import { directusRequest } from "@/lib/directus/server";
import { listAdminProducts, sanitizeProductPayload } from "@/lib/admin/queries";

export async function GET(request: Request) {
  const guard = await guardAdmin(request);
  if (guard.error) return guard.error;
  const url = new URL(request.url);
  try {
    const result = await listAdminProducts(guard.ctx.token, {
      page: Number(url.searchParams.get("page") ?? "1") || 1,
      perPage: Number(url.searchParams.get("perPage") ?? "20") || 20,
      query: url.searchParams.get("q") ?? undefined,
      status: url.searchParams.get("status") ?? undefined,
    });
    return NextResponse.json(result);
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
  const payload = sanitizeProductPayload(guard.ctx.role, body);
  if (typeof payload.slug !== "string" || !String(payload.slug).trim()) payload.slug = slugify(String(body.name_fa));
  try {
    const response = await directusRequest<{ data: { id: number } }>("/items/products", {
      token: guard.ctx.token,
      method: "POST",
      body: payload,
    });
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
