import { NextResponse } from "next/server";
import { backendErrorResponse, guardAdmin, jsonError } from "@/lib/admin/routes";
import { isWooCommerce } from "@/lib/woocommerce/env";
import type { AdminActor } from "@/lib/woocommerce/admin/service";
import { transitionWooOrder } from "@/lib/woocommerce/admin/order-flow";
import { directusRequest } from "@/lib/directus/server";
import { getAdminOrder as getDirectusOrder } from "@/lib/admin/queries";
import { allowedOrderTransitions, orderTransitionLabels } from "@/lib/admin/labels";
import type { OrderStage } from "@/lib/orders/lifecycle";

/**
 * تغییر وضعیت سفارش.
 * - WooCommerce: گذارهای چرخهٔ ONYX (پرداخت و ارسال جدا) + تاریخچه.
 * - Directus: گذارهای تحت کنترل اکستنشن.
 */

type RouteContext = { params: Promise<{ id: string }> };

function actor(ctx: { role: string; userId: string; email: string }): AdminActor {
  return { id: ctx.userId, email: ctx.email, role: ctx.role === "owner" ? "super_admin" : "manager" };
}

const wooStages: OrderStage[] = ["preparing", "ready_to_ship", "shipped", "delivered", "cancelled"];

export async function POST(request: Request, context: RouteContext) {
  const guard = await guardAdmin(request);
  if (guard.error) return guard.error;
  const { id } = await context.params;
  const body = (await request.json().catch(() => null)) as { status?: string } | null;
  const status = body?.status;
  if (!status) return jsonError(400, "وضعیت درخواستی نامعتبر است.");

  try {
    if (isWooCommerce()) {
      if (!wooStages.includes(status as OrderStage)) return jsonError(400, "وضعیت درخواستی نامعتبر است.");
      const order = await transitionWooOrder(actor(guard.ctx), id, status as OrderStage);
      return NextResponse.json({ data: order });
    }

    if (!orderTransitionLabels[status]) return jsonError(400, "وضعیت درخواستی نامعتبر است.");
    const current = await getDirectusOrder(guard.ctx.token, guard.ctx.role, id);
    if (!current) return jsonError(404, "سفارش پیدا نشد.");
    if (!allowedOrderTransitions[current.status]?.includes(status)) {
      return jsonError(409, "گذار از وضعیت فعلی به وضعیت درخواستی مجاز نیست.");
    }
    const response = await directusRequest<{ data: Record<string, unknown> }>(
      `/eyewear-commerce/orders/${encodeURIComponent(id)}/transition`,
      { token: guard.ctx.token, method: "POST", body: { status } },
    );
    return NextResponse.json({ data: response.data });
  } catch (error) {
    return backendErrorResponse(error);
  }
}