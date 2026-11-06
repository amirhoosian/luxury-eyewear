import { NextResponse } from "next/server";
import { backendErrorResponse, guardAdmin, jsonError } from "@/lib/admin/routes";
import { directusRequest } from "@/lib/directus/server";
import { listBrands, listCategories } from "@/lib/admin/queries";

/** فهرست دسته‌بندی‌ها و برندها همراه با شمارش محصولات منتشرشده. */
export async function GET(request: Request) {
  const guard = await guardAdmin(request);
  if (guard.error) return guard.error;
  try {
    const [categories, brands] = await Promise.all([
      listCategories(guard.ctx.token),
      listBrands(guard.ctx.token),
    ]);
    return NextResponse.json({ categories, brands });
  } catch (error) {
    return backendErrorResponse(error);
  }
}

type CreateBody = {
  kind?: "category" | "brand";
  name_fa?: string;
  name_en?: string;
  slug?: string;
  status?: string;
};

export async function POST(request: Request) {
  const guard = await guardAdmin(request);
  if (guard.error) return guard.error;
  const body = (await request.json().catch(() => null)) as CreateBody | null;
  if (!body || (body.kind !== "category" && body.kind !== "brand")) {
    return jsonError(400, "نوع مورد (دسته‌بندی یا برند) مشخص نیست.");
  }
  if (typeof body.name_fa !== "string" || !body.name_fa.trim()) {
    return jsonError(400, "نام فارسی الزامی است.");
  }
  const collection = body.kind === "category" ? "categories" : "brands";
  const payload = {
    name_fa: body.name_fa.trim(),
    name_en: typeof body.name_en === "string" && body.name_en.trim() ? body.name_en.trim() : null,
    slug: typeof body.slug === "string" && body.slug.trim() ? body.slug.trim() : slugify(body.name_en ?? body.name_fa),
    status: body.status === "draft" ? "draft" : "published",
  };
  try {
    const response = await directusRequest<{ data: { id: number } }>(`/items/${collection}`, {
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
  return base || `${Date.now()}`;
}
