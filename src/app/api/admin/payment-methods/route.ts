import { NextResponse } from "next/server";
import { backendErrorResponse, guardAdmin } from "@/lib/admin/routes";
import { directusRequest } from "@/lib/directus/server";

/**
 * روش‌های پرداخت — فقط برای نمایش در پنل.
 * جزئیات حساس (شماره کارت/حساب) از متغیرهای محیطی سرور می‌آید و هرگز
 * در پاسخ این مسیر بازنشر نمی‌شود؛ فیلدهای خصوصی مستقیماً کنار گذاشته می‌شوند.
 */
export async function GET(request: Request) {
  const guard = await guardAdmin(request);
  if (guard.error) return guard.error;
  try {
    const response = await directusRequest<{ data: Record<string, unknown>[] }>(
      "/items/payment_methods?fields=id,code,name_fa,name_en,payment_type,active&sort=id&limit=-1",
      { token: guard.ctx.token },
    );
    return NextResponse.json({ methods: response.data });
  } catch (error) {
    return backendErrorResponse(error);
  }
}
