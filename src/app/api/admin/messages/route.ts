import { NextResponse } from "next/server";
import { guardAdmin, jsonError } from "@/lib/admin/routes";
import { readSessionToken } from "@/lib/woocommerce/session";
import { listMessages } from "@/lib/woocommerce/admin/features";

/** Customer support inbox: list conversations with filters. */
export async function GET(request: Request) {
  const guard = await guardAdmin(request, { ownerOnly: true });
  if (guard.error) return guard.error;
  const token = await readSessionToken();
  if (!token) return jsonError(401, "نشست مدیریتی یافت نشد.");

  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status") ?? undefined;
  const search = searchParams.get("search") ?? undefined;
  const page = Number(searchParams.get("page") ?? "1");
  const perPage = Number(searchParams.get("per_page") ?? "20");

  try {
    return NextResponse.json(
      await listMessages(token, { status, search, page, perPage }),
    );
  } catch (error) {
    const status = typeof (error as { status?: number }).status === "number" ? (error as { status: number }).status : 502;
    return NextResponse.json(
      { message: error instanceof Error ? error.message : "خواندن پیام‌ها ناموفق بود." },
      { status: status >= 400 && status < 600 ? status : 502 },
    );
  }
}