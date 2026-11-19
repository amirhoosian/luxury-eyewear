import { NextResponse } from "next/server";
import { backendErrorResponse, guardAdmin, jsonError } from "@/lib/admin/routes";
import { isWooCommerce } from "@/lib/woocommerce/env";
import { getAdminOrder as getWooOrder, type AdminActor } from "@/lib/woocommerce/admin/service";
import { getAdminOrder as getDirectusOrder } from "@/lib/admin/queries";

type RouteContext = { params: Promise<{ id: string }> };

function actor(ctx: { role: string; userId: string; email: string }): AdminActor {
  return { id: ctx.userId, email: ctx.email, role: ctx.role === "owner" ? "super_admin" : "manager" };
}

export async function GET(request: Request, context: RouteContext) {
  const guard = await guardAdmin(request);
  if (guard.error) return guard.error;
  const { id } = await context.params;
  try {
    if (isWooCommerce()) {
      const order = await getWooOrder(actor(guard.ctx), id);
      if (!order) return jsonError(404, "سفارش پیدا نشد.");
      return NextResponse.json(order);
    }
    const order = await getDirectusOrder(guard.ctx.token, guard.ctx.role, id);
    if (!order) return jsonError(404, "سفارش پیدا نشد.");
    return NextResponse.json(order);
  } catch (error) {
    return backendErrorResponse(error);
  }
}