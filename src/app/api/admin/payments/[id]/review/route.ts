import { NextResponse } from "next/server";
import { backendErrorResponse, guardAdmin, jsonError } from "@/lib/admin/routes";
import { directusRequest } from "@/lib/directus/server";

type RouteContext = { params: Promise<{ id: string }> };

/**
 * تصمیم نهایی دربارهٔ پرداخت کارت‌به‌کارت: تأیید یا رد با ذکر دلیل.
 * منطق و ضبط reviewed_by/reviewed_at سمت اکستنشن انجام می‌شود؛ این مسیر
 * فقط ورودی را اعتبارسنجی و ارسال می‌کند.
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
  const payload =
    decision === "approve"
      ? { decision: "approve" }
      : { decision: "reject", rejection_reason: body?.rejection_reason?.trim() };
  try {
    const response = await directusRequest<{ data: unknown }>(
      `/eyewear-commerce/payments/${encodeURIComponent(id)}/review`,
      { token: guard.ctx.token, method: "POST", body: payload },
    );
    return NextResponse.json(response);
  } catch (error) {
    return backendErrorResponse(error);
  }
}
