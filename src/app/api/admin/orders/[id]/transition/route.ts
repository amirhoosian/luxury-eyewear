import { NextResponse } from "next/server";
import { backendErrorResponse, guardAdmin, jsonError } from "@/lib/admin/routes";
import { isWooCommerce } from "@/lib/woocommerce/env";
import { updateOrderStatus, type AdminActor } from "@/lib/woocommerce/admin/service";
import { directusRequest } from "@/lib/directus/server";
import { getAdminOrder as getDirectusOrder } from "@/lib/admin/queries";
import { allowedOrderTransitions, orderTransitionLabels } from "@/lib/admin/labels";

/**
 * تغییر وضعیت سفارش.
 * - WooCommerce: محدود به گذارهای مجاز هستهٔ Woo (pending→processing→completed …).
 * - Directus: گذارهای تحت کنترل اکستنشن.
 */

type RouteContext = { params: Promise<{ id: string }> };

function actor(ctx: { role: string; userId: string; email: string }): AdminActor {
  return { id: ctx.userId, email: ctx.email, role: ctx.role === "owner" ? "super_admin" : "manager" };
}

// WooCommerce core status transitions are validated against this allow-list of
// known statuses; Woo itself enforces the legal transition graph.
const validOrderStatuses = ["pending", "processing", "on-hold", "completed", "cancelled", "refunded", "failed"];

export async function POST(request: Request, context: RouteContext) {
  const guard = await guardAdmin(request);
  if (guard.error) return guard.error;
  const { id } = await context.params;
  const body = (await request.json().catch(() => null)) as { status?: string } | null;
  const status = body?.status;
  if (!status) return jsonError(400, "وضعیت درخواستی نامعتبر است.");

  try {
    if (isWooCommerce()) {
      // We trust Woo's own transition rules; validate the target is a known status.
      if (!validOrderStatuses.includes(status)) return jsonError(400, "وضعیت درخواستی نامعتبر است.");
      await updateOrderStatus(actor(guard.ctx), id, status);
      return NextResponse.json({ data: { status } });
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