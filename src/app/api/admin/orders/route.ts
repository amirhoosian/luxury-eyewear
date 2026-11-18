import { NextResponse } from "next/server";
import { backendErrorResponse, guardAdmin } from "@/lib/admin/routes";
import { isWooCommerce } from "@/lib/woocommerce/env";
import { listAdminOrders as listWooOrders, type AdminActor } from "@/lib/woocommerce/admin/service";
import { listAdminOrders as listDirectusOrders } from "@/lib/admin/queries";

function actor(ctx: { role: string; userId: string; email: string }): AdminActor {
  return { id: ctx.userId, email: ctx.email, role: ctx.role === "owner" ? "super_admin" : "manager" };
}

export async function GET(request: Request) {
  const guard = await guardAdmin(request);
  if (guard.error) return guard.error;
  const url = new URL(request.url);
  const params = {
    page: Number(url.searchParams.get("page") ?? "1") || 1,
    perPage: Number(url.searchParams.get("perPage") ?? "20") || 20,
    query: url.searchParams.get("q") ?? undefined,
    status: url.searchParams.get("status") ?? undefined,
  };
  try {
    if (isWooCommerce()) {
      return NextResponse.json(await listWooOrders(actor(guard.ctx), params));
    }
    return NextResponse.json(await listDirectusOrders(guard.ctx.token, guard.ctx.role, params));
  } catch (error) {
    return backendErrorResponse(error);
  }
}