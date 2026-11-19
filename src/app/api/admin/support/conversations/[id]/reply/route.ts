import { NextResponse } from "next/server";
import { guardAdmin, jsonError } from "@/lib/admin/routes";
import { supportErrorResponse } from "@/lib/support/api";
import { replySupportConversation } from "@/lib/woocommerce/admin/support";
import { readSessionToken } from "@/lib/woocommerce/session";


type RouteContext = { params: Promise<{ id: string }> };

/** Post a support reply to a conversation. */
export async function POST(request: Request, context: RouteContext) {
  const guard = await guardAdmin(request, { ownerOnly: true });
  if (guard.error) return guard.error;
  const token = await readSessionToken();
  if (!token) return jsonError(401, "نشست مدیریتی یافت نشد.");
  const { id } = await context.params;

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const text = typeof body?.body === "string" ? body.body.trim() : "";
  if (!text || text.length > 2000) {
    return jsonError(400, "متن پاسخ باید بین ۱ تا ۲۰۰۰ کاراکتر باشد.");
  }

  try {
    return NextResponse.json(await replySupportConversation(token, id, text), { status: 201 });
  } catch (error) {
    return supportErrorResponse(error);
  }
}