import { directusRequest } from "@/lib/directus/server";
import { getAccessToken, getSessionUser } from "@/lib/directus/session";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import "server-only";

/**
 * Middleware for protecting admin routes.
 * Only authenticated users with administrator role can access /admin.
 *
 * SECURITY:
 * - Verifies authentication via getSessionUser() which checks HttpOnly cookies
 * - Fetches user role from Directus server-side using authenticated API
 * - Checks role.admin_access flag (Directus built-in admin indicator)
 * - Fails safely by redirecting to login on any error
 * - Cannot be bypassed through client-side manipulation
 */
export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Protect admin routes
  if (pathname.startsWith("/admin")) {
    const user = await getSessionUser();

    // Redirect to login if not authenticated
    if (!user) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("redirect", pathname);
      return NextResponse.redirect(loginUrl);
    }

    // Check if user has administrator role
    try {
      const token = await getAccessToken();

      if (token) {
        // Fetch user role with admin_access flag from Directus
        const userData = await directusRequest<{
          data: {
            role: {
              id: string;
              name: string;
              admin_access: boolean | null;
            } | null;
          } | null;
        }>(`/users/${user.id}?fields=role.id,role.name,role.admin_access`, {
          token,
        });

        // Check if user has admin access via role.admin_access flag
        // This is the Directus built-in indicator for administrative privileges
        const isAdmin = userData.data?.role?.admin_access === true;

        if (!isAdmin) {
          // User is authenticated but not an admin - redirect to account
          const accountUrl = new URL("/account", request.url);
          return NextResponse.redirect(accountUrl);
        }
      } else {
        // Token refresh failed - redirect to login
        const loginUrl = new URL("/login", request.url);
        loginUrl.searchParams.set("redirect", pathname);
        return NextResponse.redirect(loginUrl);
      }
    } catch {
      // If we can't verify the role, fail safely by redirecting to login
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("redirect", pathname);
      return NextResponse.redirect(loginUrl);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: "/admin/:path*",
};
