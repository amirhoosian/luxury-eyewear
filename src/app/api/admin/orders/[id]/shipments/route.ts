import { NextResponse } from "next/server";
import { backendErrorResponse, guardAdmin, jsonError } from "@/lib/admin/routes";
import { directusRequest } from "@/lib/directus/server";
import { getAdminOrder } from "@/lib/admin/queries";
import { isWooCommerce } from "@/lib/woocommerce/env";
import type { AdminActor } from "@/lib/woocommerce/admin/service";
import { createWooShipment } from "@/lib/woocommerce/admin/order-flow";

type RouteContext = { params: Promise<{ id: string }> };

function actor(ctx: { role: string; userId: string; email: string }): AdminActor {
  return { id: ctx.userId, email: ctx.email, role: ctx.role === "owner" ? "super_admin" : "manager" };
}

/** ثبت یا به‌روزرسانی مرسولهٔ ارسال و شمارهٔ رهگیری. */
export async function POST(request: Request, context: RouteContext) {
  const guard = await guardAdmin(request);
  if (guard.error) return guard.error;
  const { id } = await context.params;
  const body = (await request.json().catch(() => null)) as { carrier_name?: string; tracking_number?: string } | null;
  const carrier = body?.carrier_name?.trim();
  const tracking = body?.tracking_number?.trim();
  if (!carrier || !tracking) return jsonError(400, "نام شرکت حمل و شمارهٔ رهگیری الزامی است.");
  try {
    if (isWooCommerce()) {
      const order = await createWooShipment(actor(guard.ctx), id, {
        carrier_name: carrier,
        tracking_number: tracking,
      });
      return NextResponse.json({ data: order });
    }

    const current = await getAdminOrder(guard.ctx.token, guard.ctx.role, id);
    if (!current) return jsonError(404, "سفارش پیدا نشد.");
    if (current.status !== "processing") {
      return jsonError(409, "ثبت ارسال فقط برای سفارشِ در حال آماده‌سازی مجاز است.");
    }
    const response = await directusRequest<{ data: Record<string, unknown> }>(
      `/eyewear-commerce/orders/${encodeURIComponent(id)}/shipments`,
      { token: guard.ctx.token, method: "POST", body: { carrier_name: carrier, tracking_number: tracking } },
    );
    return NextResponse.json({ data: response.data });
  } catch (error) {
    return backendErrorResponse(error);
  }
}
