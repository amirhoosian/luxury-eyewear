import { NextResponse } from "next/server";
import { backendErrorResponse, guardAdmin, jsonError } from "@/lib/admin/routes";
import { isWooCommerce } from "@/lib/woocommerce/env";
import {
  createTerm,
  listBrands as listWooBrands,
  listCategories as listWooCategories,
  type AdminActor,
} from "@/lib/woocommerce/admin/service";
import { listBrands as listDirectusBrands, listCategories as listDirectusCategories } from "@/lib/admin/queries";
import { directusRequest } from "@/lib/directus/server";

function actor(ctx: { role: string; userId: string; email: string }): AdminActor {
  return { id: ctx.userId, email: ctx.email, role: ctx.role === "owner" ? "super_admin" : "manager" };
}

/** فهرست دسته‌بندی‌ها و برندها همراه با شمارش محصولات منتشرشده. */
export async function GET(request: Request) {
  const guard = await guardAdmin(request);
  if (guard.error) return guard.error;
  try {
    if (isWooCommerce()) {
      const [categories, brands] = await Promise.all([
        listWooCategories(actor(guard.ctx)),
        listWooBrands(actor(guard.ctx)),
      ]);
      return NextResponse.json({ categories, brands });
    }
    const [categories, brands] = await Promise.all([
      listDirectusCategories(guard.ctx.token),
      listDirectusBrands(guard.ctx.token),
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

  try {
    if (isWooCommerce()) {
      const name = body.name_fa.trim();
      return NextResponse.json(await createTerm(actor(guard.ctx), body.kind, name, body.slug));
    }

    const collection = body.kind === "category" ? "categories" : "brands";
    const payload = {
      name_fa: body.name_fa.trim(),
      name_en: typeof body.name_en === "string" && body.name_en.trim() ? body.name_en.trim() : null,
      slug: typeof body.slug === "string" && body.slug.trim() ? body.slug.trim() : slugify(body.name_en ?? body.name_fa),
      status: body.status === "draft" ? "draft" : "published",
    };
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