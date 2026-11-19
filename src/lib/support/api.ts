import { NextResponse } from "next/server";
import { SupportRestError } from "@/lib/woocommerce/admin/support";

/** Map a support REST failure to a safe JSON response for the browser. */
export function supportErrorResponse(error: unknown): NextResponse {
  const status = error instanceof SupportRestError ? error.status : 502;
  const message = error instanceof Error ? error.message : "خطا در ارتباط با سرویس پشتیبانی.";
  return NextResponse.json({ message }, { status: status >= 400 && status < 600 ? status : 502 });
}