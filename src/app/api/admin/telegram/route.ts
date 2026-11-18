import { NextResponse } from "next/server";
import { guardAdmin, jsonError } from "@/lib/admin/routes";
import { readSessionToken } from "@/lib/woocommerce/session";
import {
  getTelegramSettings,
  saveTelegramToken,
  testTelegram,
  toggleTelegram,
} from "@/lib/woocommerce/admin/features";

function errorResponse(error: unknown): NextResponse {
  const status = typeof (error as { status?: number }).status === "number" ? (error as { status: number }).status : 502;
  return NextResponse.json(
    { message: error instanceof Error ? error.message : "درخواست ناموفق بود." },
    { status: status >= 400 && status < 600 ? status : 502 },
  );
}

/** Telegram integration settings. The bot token is stored server-side and never returned. */
export async function GET(request: Request) {
  const guard = await guardAdmin(request, { ownerOnly: true });
  if (guard.error) return guard.error;
  const token = await readSessionToken();
  if (!token) return jsonError(401, "نشست مدیریتی یافت نشد.");
  try {
    return NextResponse.json(await getTelegramSettings(token));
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
  const action = typeof body?.action === "string" ? body.action : "";

  try {
    if (action === "save") {
      const value = typeof body?.token === "string" ? body.token.trim() : "";
      if (!value) return jsonError(400, "توکن ربات خالی است.");
      return NextResponse.json(await saveTelegramToken(token, value));
    }
    if (action === "toggle") {
      return NextResponse.json(await toggleTelegram(token, Boolean(body?.enabled)));
    }
    if (action === "test") {
      return NextResponse.json(await testTelegram(token));
    }
    return jsonError(400, "عملیات نامعتبر است.");
  } catch (error) {
    return errorResponse(error);
  }
}