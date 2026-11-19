import { NextResponse } from "next/server";
import { guardAdmin, jsonError } from "@/lib/admin/routes";
import { readSessionToken } from "@/lib/woocommerce/session";
import { createAnnouncement, listAllAnnouncements } from "@/lib/woocommerce/admin/features";

function errorResponse(error: unknown): NextResponse {
  const status = typeof (error as { status?: number }).status === "number" ? (error as { status: number }).status : 502;
  return NextResponse.json(
    { message: error instanceof Error ? error.message : "درخواست ناموفق بود." },
    { status: status >= 400 && status < 600 ? status : 502 },
  );
}

/** Global announcements: list (admin) and create. */
export async function GET(request: Request) {
  const guard = await guardAdmin(request, { ownerOnly: true });
  if (guard.error) return guard.error;
  const token = await readSessionToken();
  if (!token) return jsonError(401, "نشست مدیریتی یافت نشد.");
  try {
    return NextResponse.json({ announcements: await listAllAnnouncements(token) });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request) {
  const guard = await guardAdmin(request, { ownerOnly: true });
  if (guard.error) return guard.error;
  const token = await readSessionToken();
  if (!token) return jsonError(401, "نشست مدیریتی یافت نشد.");

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const title = typeof body?.title === "string" ? body.title.trim() : "";
  const message = typeof body?.message === "string" ? body.message.trim() : "";
  if (!title || !message) return jsonError(400, "عنوان و متن اعلان الزامی است.");

  try {
    const created = await createAnnouncement(token, {
      title,
      message,
      image: typeof body?.image === "string" && body.image.trim() ? body.image.trim() : null,
      link: typeof body?.link === "string" && body.link.trim() ? body.link.trim() : null,
      link_text: typeof body?.link_text === "string" && body.link_text.trim() ? body.link_text.trim() : null,
      priority: typeof body?.priority === "number" && Number.isFinite(body.priority) ? Math.max(0, Math.min(100, Math.round(body.priority))) : 0,
      style: body?.style === "urgent" || body?.style === "promo" ? body.style : "default",
      published: Boolean(body?.published),
      starts_at: typeof body?.starts_at === "string" && body.starts_at ? body.starts_at : null,
      ends_at: typeof body?.ends_at === "string" && body.ends_at ? body.ends_at : null,
    });
    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}