import { directusRequest } from "@/lib/directus/server";
import { getAccessToken, getSessionUser } from "@/lib/directus/session";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import "server-only";

/**
 * Middleware for protecting admin routes.
 * Only authenticated users whose role carries an admin_access policy can access /admin.
 *
 * SECURITY:
 * - Verifies authentication via getSessionUser() which checks HttpOnly cookies
 * - Fetches user role from Directus server-side using authenticated API
 * - Checks admin_access on the policies attached to the role. Since Directus 11,
 *   admin_access lives on policies (directus_access), not on the role itself —
 *   requesting role.admin_access silently drops the whole role expansion.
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

    // Check whether the user's role has an admin_access policy
    try {
      const token = await getAccessToken();

      if (token) {
        let isAdmin = false;
        try {
          // Customers may not read their own `role` field (scoped directus_users
          // permission) and cannot read directus_access at all — either case
          // simply means the user is not an administrator.
          const userData = await directusRequest<{
            data: { role: string | null } | null;
          }>(`/users/${user.id}?fields=role`, {
            token,
          });
          const roleId = userData.data?.role;
          if (roleId) {
            const access = await directusRequest<{
              data: { policy: { admin_access: boolean | null } | null }[] | null;
            }>(`/access?filter[role][_eq]=${roleId}&fields=policy.admin_access`, {
              token,
            });
            isAdmin = (access.data ?? []).some((row) => row.policy?.admin_access === true);
          }
        } catch {
          isAdmin = false;
        }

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
