import { NextResponse } from "next/server";
import { backendErrorResponse, guardAdmin, jsonError } from "@/lib/admin/routes";
import { directusRequest } from "@/lib/directus/server";
import { isWooCommerce } from "@/lib/woocommerce/env";
import type { AdminActor } from "@/lib/woocommerce/admin/service";
import { reviewWooPayment } from "@/lib/woocommerce/admin/order-flow";

type RouteContext = { params: Promise<{ id: string }> };

function actor(ctx: { role: string; userId: string; email: string }): AdminActor {
  return { id: ctx.userId, email: ctx.email, role: ctx.role === "owner" ? "super_admin" : "manager" };
}

/**
 * تصمیم نهایی دربارهٔ پرداخت کارت‌به‌کارت: تأیید یا رد با ذکر دلیل.
 * - WooCommerce: شناسهٔ سفارش است؛ پرداخت، وضعیت آماده‌سازی و تاریخچه به‌روزرسانی می‌شود.
 * - Directus: منطق در اکستنشن eyewear-commerce است.
 */
export async function POST(request: Request, context: RouteContext) {
  const guard = await guardAdmin(request);
  if (guard.error) return guard.error;
  const { id } = await context.params;
  const body = (await request.json().catch(() => null)) as { decision?: string; rejection_reason?: string } | null;
  const decision = body?.decision;
  if (decision !== "approve" && decision !== "reject") return jsonError(400, "تصمیم باید تأیید یا رد باشد.");
  if (decision === "reject" && !body?.rejection_reason?.trim()) {
    return jsonError(400, "برای رد پرداخت، ذکر دلیل الزامی است.");
  }

  try {
    if (isWooCommerce()) {
      const order = await reviewWooPayment(
        actor(guard.ctx),
        id,
        decision,
        decision === "reject" ? body?.rejection_reason : undefined,
      );
      return NextResponse.json({ data: order });
    }

    const payload =
      decision === "approve"
        ? { decision: "approve" }
        : { decision: "reject", rejection_reason: body?.rejection_reason?.trim() };
    const response = await directusRequest<{ data: unknown }>(
      `/eyewear-commerce/payments/${encodeURIComponent(id)}/review`,
      { token: guard.ctx.token, method: "POST", body: payload },
    );
    return NextResponse.json(response);
  } catch (error) {
    return backendErrorResponse(error);
  }
}
