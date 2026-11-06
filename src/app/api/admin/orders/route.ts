import { NextResponse } from "next/server";
import { backendErrorResponse, guardAdmin } from "@/lib/admin/routes";
import { listAdminOrders } from "@/lib/admin/queries";

export async function GET(request: Request) {
  const guard = await guardAdmin(request);
  if (guard.error) return guard.error;
  const url = new URL(request.url);
  try {
    const result = await listAdminOrders(guard.ctx.token, guard.ctx.role, {
      page: Number(url.searchParams.get("page") ?? "1") || 1,
      perPage: Number(url.searchParams.get("perPage") ?? "20") || 20,
      query: url.searchParams.get("q") ?? undefined,
      status: url.searchParams.get("status") ?? undefined,
    });
    return NextResponse.json(result);
  } catch (error) {
    return backendErrorResponse(error);
  }
}
