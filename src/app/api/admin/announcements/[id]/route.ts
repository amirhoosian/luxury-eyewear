import { NextResponse } from "next/server";
import { guardAdmin, jsonError } from "@/lib/admin/routes";
import { readSessionToken } from "@/lib/woocommerce/session";
import { deleteAnnouncement, updateAnnouncement } from "@/lib/woocommerce/admin/features";

type RouteContext = { params: Promise<{ id: string }> };

function errorResponse(error: unknown): NextResponse {
  const status = typeof (error as { status?: number }).status === "number" ? (error as { status: number }).status : 502;
  return NextResponse.json(
    { message: error instanceof Error ? error.message : "درخواست ناموفق بود." },
    { status: status >= 400 && status < 600 ? status : 502 },
  );
}

async function requireAdmin(request: Request) {
  const guard = await guardAdmin(request, { ownerOnly: true });
  if (guard.error) return { error: guard.error } as const;
  const token = await readSessionToken();
  if (!token) return { error: jsonError(401, "نشست مدیریتی یافت نشد.") } as const;
  return { token } as const;
}

export async function PATCH(request: Request, context: RouteContext) {
  const auth = await requireAdmin(request);
  if ("error" in auth) return auth.error;
  const { id } = await context.params;
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return jsonError(400, "دادهٔ نامعتبر است.");

  const patch: Parameters<typeof updateAnnouncement>[2] = {};
  if (typeof body.title === "string") patch.title = body.title.trim();
  if (typeof body.message === "string") patch.message = body.message.trim();
  if (typeof body.image === "string" || body.image === null) patch.image = body.image as string | null;
  if (typeof body.link === "string" || body.link === null) patch.link = body.link as string | null;
  if (typeof body.link_text === "string" || body.link_text === null) patch.link_text = body.link_text as string | null;
  if (typeof body.priority === "number" && Number.isFinite(body.priority)) patch.priority = Math.max(0, Math.min(100, Math.round(body.priority)));
  if (body.style === "default" || body.style === "urgent" || body.style === "promo") patch.style = body.style;
  if (typeof body.published === "boolean") patch.published = body.published;
  if (typeof body.starts_at === "string" || body.starts_at === null) patch.starts_at = body.starts_at as string | null;
  if (typeof body.ends_at === "string" || body.ends_at === null) patch.ends_at = body.ends_at as string | null;

  try {
    return NextResponse.json(await updateAnnouncement(auth.token, id, patch));
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  const auth = await requireAdmin(request);
  if ("error" in auth) return auth.error;
  const { id } = await context.params;
  try {
    await deleteAnnouncement(auth.token, id);
    return NextResponse.json({ deleted: true });
  } catch (error) {
    return errorResponse(error);
  }
}