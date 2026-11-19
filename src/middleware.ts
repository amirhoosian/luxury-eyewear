import { getAdminAccess } from "@/lib/admin/session";
import { isWooCommerce } from "@/lib/woocommerce/env";
import { getWooAdminAccess } from "@/lib/woocommerce/admin/guard";
import { SESSION_COOKIE } from "@/lib/woocommerce/session";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import "server-only";

/**
 * Middleware for protecting admin routes.
 *
 * Role resolution is entirely server-side and dispatches by BACKEND:
 * - woocommerce: the `onyx_at` JWT identifies the WordPress user; the
 *   WordPress `administrator` (SUPER_ADMIN) or `onyx_manager` role grants
 *   access (verified against WordPress, never a browser claim).
 * - directus: the existing Directus policy-based check is used unchanged.
 *
 * SECURITY:
 * - Nothing from the browser is trusted beyond the opaque session cookie.
 * - Fails safely by redirecting to the admin login on any error.
 * - /admin/login stays reachable so guests get a dedicated admin login
 *   screen and non-admin users get an access-denied experience.
 */

type AdminState = "admin" | "authenticated" | "guest";

async function resolveAdminState(request: NextRequest): Promise<AdminState> {
  if (isWooCommerce()) {
    // Pass the cookie explicitly: `cookies()` is not available in middleware.
    const token = request.cookies.get(SESSION_COOKIE)?.value ?? null;
    const access = await getWooAdminAccess(token);
    return access.state;
  }
  const access = await getAdminAccess();
  return access.state;
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const state = await resolveAdminState(request);

  if (pathname === "/admin/login") {
    if (state === "admin") {
      return NextResponse.redirect(new URL("/admin", request.url));
    }
    return NextResponse.next();
  }

  if (state === "guest") {
    const loginUrl = new URL("/admin/login", request.url);
    loginUrl.searchParams.set("redirect", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (state === "authenticated") {
    // احراز هویت شده اما بدون نقش مدیریتی: تجربهٔ رد دسترسی.
    const loginUrl = new URL("/admin/login", request.url);
    loginUrl.searchParams.set("denied", "1");
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: "/admin/:path*",
};