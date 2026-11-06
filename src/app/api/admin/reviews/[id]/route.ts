import { NextResponse } from "next/server";
import { backendErrorResponse, guardAdmin, jsonError } from "@/lib/admin/routes";
import { directusRequest } from "@/lib/directus/server";

type RouteContext = { params: Promise<{ id: string }> };

/** تأیید یا رد دیدگاه (تغییر وضعیت به published/rejected) یا حذف کامل. */
export async function PATCH(request: Request, context: RouteContext) {
  const guard = await guardAdmin(request);
  if (guard.error) return guard.error;
  const { id } = await context.params;
  const body = (await request.json().catch(() => null)) as { status?: string } | null;
  if (!body || (body.status !== "published" && body.status !== "rejected" && body.status !== "pending")) {
    return jsonError(400, "وضعیت دیدگاه نامعتبر است.");
  }
  try {
    await directusRequest(`/items/product_reviews/${encodeURIComponent(id)}`, {
      token: guard.ctx.token,
      method: "PATCH",
      body: { status: body.status },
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
  try {
    await directusRequest(`/items/product_reviews/${encodeURIComponent(id)}`, {
      token: guard.ctx.token,
      method: "DELETE",
    });
    return NextResponse.json({ deleted: true });
  } catch (error) {
    return backendErrorResponse(error);
  }
}
