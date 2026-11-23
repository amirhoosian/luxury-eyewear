import { NextResponse } from "next/server";
import { backendErrorResponse, guardAdmin } from "@/lib/admin/routes";
import { isWooCommerce } from "@/lib/woocommerce/env";
import { listWooPaymentQueue } from "@/lib/woocommerce/admin/order-flow";
import type { AdminActor } from "@/lib/woocommerce/admin/service";
import { directusRequest } from "@/lib/directus/server";

/**
 * صف بررسی پرداخت‌های کارت‌به‌کارت.
 * - WooCommerce: سفارش‌هایی که رسید فرستاده‌اند و منتظر تأیید هستند.
 * - Directus: اکستنشن eyewear-commerce.
 */

function actor(ctx: { role: string; userId: string; email: string }): AdminActor {
  return { id: ctx.userId, email: ctx.email, role: ctx.role === "owner" ? "super_admin" : "manager" };
}

export async function GET(request: Request) {
  const guard = await guardAdmin(request);
  if (guard.error) return guard.error;

  if (isWooCommerce()) {
    try {
      return NextResponse.json({ data: await listWooPaymentQueue(actor(guard.ctx)) });
    } catch (error) {
      return backendErrorResponse(error);
    }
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
