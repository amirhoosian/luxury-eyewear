import { NextResponse } from "next/server";
import { backendErrorResponse, guardAdmin } from "@/lib/admin/routes";
import { isWooCommerce } from "@/lib/woocommerce/env";
import { directusRequest } from "@/lib/directus/server";

/**
 * صف بررسی پرداخت‌های کارت‌به‌کارت.
 * Directus: اکستنشن eyewear-commerce.
 * WooCommerce: پرداخت آنلاین/COD است و صف دستی ندارد؛ لیست خالی برگردانده می‌شود.
 */
export async function GET(request: Request) {
  const guard = await guardAdmin(request);
  if (guard.error) return guard.error;

  if (isWooCommerce()) {
    return NextResponse.json({
      data: [],
      note: "در ووکامرسس پرداخت‌ها از طریق درگاه‌ها انجام می‌شود و صف بررسی دستی ندارد.",
    });
  }

  try {
    const response = await directusRequest<{ data: unknown }>("/eyewear-commerce/payments/review-queue", {
      token: guard.ctx.token,
    });
    return NextResponse.json(response);
  } catch (error) {
    return backendErrorResponse(error);
  }
}