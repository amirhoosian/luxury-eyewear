import { NextResponse } from "next/server";
import { guardAdmin, jsonError } from "@/lib/admin/routes";
import { supportErrorResponse } from "@/lib/support/api";
import { listSupportConversations } from "@/lib/woocommerce/admin/support";
import { readSessionToken } from "@/lib/woocommerce/session";


/** Support inbox: list conversations with filters. Owner-only. */
export async function GET(request: Request) {
  const guard = await guardAdmin(request, { ownerOnly: true });
  if (guard.error) return guard.error;
  const token = await readSessionToken();
  if (!token) return jsonError(401, "نشست مدیریتی یافت نشد.");

  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status") ?? undefined;
  const department = searchParams.get("department") ?? undefined;
  const search = searchParams.get("search") ?? undefined;
  const page = Number(searchParams.get("page") ?? "1");
  const perPage = Number(searchParams.get("per_page") ?? "20");

  try {
    return NextResponse.json(
      await listSupportConversations(token, { status, department, search, page, perPage }),
    );
  } catch (error) {
    return supportErrorResponse(error);
  }
}