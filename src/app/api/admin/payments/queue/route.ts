import { NextResponse } from "next/server";
import { backendErrorResponse, guardAdmin } from "@/lib/admin/routes";
import { directusRequest } from "@/lib/directus/server";

/** صف بررسی پرداخت‌های کارت‌به‌کارت در انتظار تصمیم (نقطهٔ پایانی اکستنشن). */
export async function GET(request: Request) {
  const guard = await guardAdmin(request);
  if (guard.error) return guard.error;
  try {
    const response = await directusRequest<{ data: unknown }>("/eyewear-commerce/payments/review-queue", {
      token: guard.ctx.token,
    });
    return NextResponse.json(response);
  } catch (error) {
    return backendErrorResponse(error);
  }
}
