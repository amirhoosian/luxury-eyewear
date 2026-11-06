import "server-only";
import { NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/api/security";
import { DirectusError } from "@/lib/directus/server";
import { getAdminAccess, type AdminContext } from "./session";

/** نگهبان مشترک Route Handlerهای مدیریتی؛ نتیجه را با یونین برمی‌گرداند. */

export type GuardResult = { ctx: AdminContext; error?: undefined } | { ctx?: undefined; error: NextResponse };

export async function guardAdmin(request: Request, options: { ownerOnly?: boolean } = {}): Promise<GuardResult> {
  if (!assertSameOrigin(request)) return { error: jsonError(403, "درخواست نامعتبر است.") };
  const access = await getAdminAccess();
  if (access.state === "guest") return { error: jsonError(401, "برای این عملیات باید وارد حساب شوید.") };
  if (access.state === "authenticated") return { error: jsonError(403, "به بخش مدیریت دسترسی ندارید.") };
  if (options.ownerOnly && access.context.role !== "owner") {
    return { error: jsonError(403, "این عملیات فقط برای مالک فروشگاه مجاز است.") };
  }
  return { ctx: access.context };
}

export function jsonError(status: number, message: string): NextResponse {
  return NextResponse.json({ message }, { status });
}

/** پیام خطای Directus/اکستنشن را به پاسخ شفاف کلاینت تبدیل می‌کند. */
export async function forwardBackendError(response: Response): Promise<NextResponse> {
  const payload: unknown = await response.json().catch(() => null);
  const message =
    payload && typeof payload === "object" && "errors" in payload
      ? (payload as { errors?: { message?: string }[] }).errors?.[0]?.message
      : (payload as { message?: string } | null)?.message;
  return jsonError(response.status >= 400 ? response.status : 502, message ?? "درخواست به سرویس فروشگاه ناموفق بود.");
}

/** پرتاب‌شدهٔ directusRequest (DirectusError) را به پاسخ کلاینت نگاشت می‌کند. */
export function backendErrorResponse(error: unknown): NextResponse {
  if (error instanceof DirectusError) return jsonError(error.status >= 400 ? error.status : 502, error.message);
  console.error("Admin API error:", error);
  return jsonError(502, "درخواست به سرویس فروشگاه ناموفق بود.");
}
