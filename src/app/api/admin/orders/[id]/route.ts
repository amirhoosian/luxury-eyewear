import { NextResponse } from "next/server";
import { backendErrorResponse, guardAdmin, jsonError } from "@/lib/admin/routes";
import { getAdminOrder } from "@/lib/admin/queries";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(request: Request, context: RouteContext) {
  const guard = await guardAdmin(request);
  if (guard.error) return guard.error;
  const { id } = await context.params;
  try {
    const order = await getAdminOrder(guard.ctx.token, guard.ctx.role, id);
    if (!order) return jsonError(404, "سفارش پیدا نشد.");
    return NextResponse.json(order);
  } catch (error) {
    return backendErrorResponse(error);
  }
}
