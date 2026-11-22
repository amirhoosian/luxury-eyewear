import { NextResponse } from "next/server";
import { backendErrorResponse, guardAdmin } from "@/lib/admin/routes";
import { isWooCommerce } from "@/lib/woocommerce/env";
import { seedDefaultShippingMethods } from "@/lib/woocommerce/shipping";

/**
 * Explicitly create the default postal/courier methods when the store has no
 * shipping methods yet. This is an administrator action; it is never invoked
 * implicitly on page load, so production configuration is not changed by a GET.
 */
export async function POST(request: Request) {
  const guard = await guardAdmin(request);
  if (guard.error) return guard.error;
  if (!isWooCommerce()) {
    return NextResponse.json(
      { message: "افزودن روش‌های پیش‌فرض در حالت Directus پشتیبانی نمی‌شود." },
      { status: 400 },
    );
  }
  try {
    return NextResponse.json(await seedDefaultShippingMethods());
  } catch (error) {
    return backendErrorResponse(error);
  }
}