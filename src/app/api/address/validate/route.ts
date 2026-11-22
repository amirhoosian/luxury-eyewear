import { NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/api/security";
import { AppError } from "@/lib/errors/messages";
import { errorResponse } from "@/lib/errors/response";
import { validateShippingAddress } from "@/lib/shipping/validation";

/**
 * Server-side address validation used by the checkout before an address is
 * persisted. It is intentionally independent of any commerce backend so the
 * same rules apply to WooCommerce and Directus.
 */
export async function POST(request: Request) {
  if (!assertSameOrigin(request)) {
    return NextResponse.json({ message: "درخواست نامعتبر است." }, { status: 403 });
  }
  const body = (await request.json().catch(() => null)) as unknown;
  const record = body && typeof body === "object" ? (body as Record<string, unknown>) : {};
  const address = "address" in record ? record.address : body;
  const result = validateShippingAddress(address);
  if (!result.ok) {
    const message = Object.values(result.errors).find(Boolean) ?? "اطلاعات آدرس معتبر نیست.";
    return errorResponse(new AppError(message, { status: 400, code: "validation", fields: result.errors }));
  }
  return NextResponse.json({ ok: true, value: result.value });
}