import { NextResponse } from "next/server";
import { backendErrorResponse, guardAdmin, jsonError } from "@/lib/admin/routes";
import { directusRequest } from "@/lib/directus/server";
import { getAdminOrder } from "@/lib/admin/queries";
import { allowedOrderTransitions, orderTransitionLabels } from "@/lib/admin/labels";

/**
 * تغییر وضعیت سفارش — فقط گذارهای مجاز اکستنشن پذیرفته می‌شوند و
 * خود فراخوانی به نقطهٔ پایانی اکستنشن (enforced transitions) انجام می‌شود،
 * نه نوشتن مستقیم روی آیتم سفارش.
 */

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: Request, context: RouteContext) {
  const guard = await guardAdmin(request);
  if (guard.error) return guard.error;
  const { id } = await context.params;
  const body = (await request.json().catch(() => null)) as { status?: string } | null;
  const status = body?.status;
  if (!status || !orderTransitionLabels[status]) return jsonError(400, "وضعیت درخواستی نامعتبر است.");
  try {
    const current = await getAdminOrder(guard.ctx.token, guard.ctx.role, id);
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
