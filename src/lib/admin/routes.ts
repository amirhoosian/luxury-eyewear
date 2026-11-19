import "server-only";
import { NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/api/security";
import { DirectusError } from "@/lib/directus/server";
import { getAdminAccess, type AdminContext } from "./session";
import { isWooCommerce } from "@/lib/woocommerce/env";
import { getWooAdminAccess } from "@/lib/woocommerce/admin/guard";

/**
 * Shared guard for admin Route Handlers. Dispatches by BACKEND:
 * - directus: existing Directus policy-based role detection.
 * - woocommerce: JWT session → WordPress role (super_admin/manager).
 * The result is normalised to a common AdminContext so route handlers stay
 * backend-agnostic. Role values: "owner" (SUPER_ADMIN) | "manager".
 */

export type GuardResult =
  | { ctx: AdminContext; error?: undefined }
  | { ctx?: undefined; error: NextResponse };

export async function guardAdmin(request: Request, options: { ownerOnly?: boolean } = {}): Promise<GuardResult> {
  if (!assertSameOrigin(request)) return { error: jsonError(403, "درخواست نامعتبر است.") };

  if (isWooCommerce()) {
    const access = await getWooAdminAccess();
    if (access.state === "guest") return { error: jsonError(401, "برای این عملیات باید وارد حساب شوید.") };
    if (access.state === "authenticated") return { error: jsonError(403, "به بخش مدیریت دسترسی ندارید.") };
    const woo = access.context;
    if (options.ownerOnly && woo.role !== "super_admin") {
      return { error: jsonError(403, "این عملیات فقط برای مالک فروشگاه مجاز است.") };
    }
    const ctx: AdminContext = {
      role: woo.role === "super_admin" ? "owner" : "manager",
      token: "", // WooCommerce auth uses server-side consumer key/secret, not a user token.
      userId: woo.userId,
      email: woo.email,
      name: woo.name,
    };
    return { ctx };
  }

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
  // WcApiError carries a status too.
  if (error && typeof error === "object" && "status" in error) {
    const status = Number((error as { status?: number }).status);
    if (Number.isFinite(status) && status >= 400) {
      const message = error instanceof Error ? error.message : "درخواست به سرویس فروشگاه ناموفق بود.";
      return jsonError(status, message);
    }
  }
  console.error("Admin API error:", error);
  return jsonError(502, "درخواست به سرویس فروشگاه ناموفق بود.");
}