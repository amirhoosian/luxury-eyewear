import { getAdminAccess } from "@/lib/admin/session";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import "server-only";

/**
 * Middleware for protecting admin routes.
 * Only authenticated users whose role carries an admin_access policy (Owner)
 * or the "Eyewear Store Manager" policy can access /admin.
 *
 * SECURITY:
 * - Role is resolved entirely server-side via getAdminAccess(); nothing from
 *   the browser is trusted.
 * - Directus 11 note (verified against a live instance): a Manager token
 *   cannot read directus_access (403), but can read its own role name via
 *   /users/me — getAdminAccess falls back to that server-fetched role name.
 * - Fails safely by redirecting to the admin login on any error.
 * - /admin/login stays reachable so guests get a dedicated admin login
 *   screen and non-admin users get an access-denied experience.
 */
export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname === "/admin/login") {
    const access = await getAdminAccess();
    if (access.state === "admin") {
      return NextResponse.redirect(new URL("/admin", request.url));
    }
    return NextResponse.next();
  }

  const access = await getAdminAccess();

  if (access.state === "guest") {
    const loginUrl = new URL("/admin/login", request.url);
    loginUrl.searchParams.set("redirect", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (access.state === "authenticated") {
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
