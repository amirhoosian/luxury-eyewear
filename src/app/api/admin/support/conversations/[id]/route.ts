import { NextResponse } from "next/server";
import { guardAdmin, jsonError } from "@/lib/admin/routes";
import { supportErrorResponse } from "@/lib/support/api";
import { getSupportConversation, updateSupportConversation } from "@/lib/woocommerce/admin/support";
import { readSessionToken } from "@/lib/woocommerce/session";


type RouteContext = { params: Promise<{ id: string }> };

/** Fetch a support conversation with its full message history (marks it read). */
export async function GET(request: Request, context: RouteContext) {
  const guard = await guardAdmin(request, { ownerOnly: true });
  if (guard.error) return guard.error;
  const token = await readSessionToken();
  if (!token) return jsonError(401, "نشست مدیریتی یافت نشد.");
  const { id } = await context.params;
  try {
    return NextResponse.json(await getSupportConversation(token, id));
  } catch (error) {
    return supportErrorResponse(error);
  }
}

/** Update conversation status and/or assignee. */
export async function PATCH(request: Request, context: RouteContext) {
  const guard = await guardAdmin(request, { ownerOnly: true });
  if (guard.error) return guard.error;
  const token = await readSessionToken();
  if (!token) return jsonError(401, "نشست مدیریتی یافت نشد.");
  const { id } = await context.params;

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const patch: { status?: string; assignee?: number | null } = {};

  if (typeof body?.status === "string" && body.status.trim()) {
    const status = body.status.trim();
    if (!["open", "waiting", "answered", "closed"].includes(status)) {
      return jsonError(400, "وضعیت نامعتبر است.");
    }
    patch.status = status;
  }
  if (body?.assignee !== undefined) {
    patch.assignee = body.assignee === null ? null : Number(body.assignee) || null;
  }
  if (!patch.status && patch.assignee === undefined) {
    return jsonError(400, "تغییری ارسال نشد.");
  }

  try {
    return NextResponse.json(await updateSupportConversation(token, id, patch));
  } catch (error) {
    return supportErrorResponse(error);
  }
}