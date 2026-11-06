import { directusRequest } from "@/lib/directus/server";
import { getAccessToken, getSessionUser } from "@/lib/directus/session";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import "server-only";

/**
 * Middleware for protecting admin routes.
 * Only authenticated users with administrator role can access /admin.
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
        const userData = await directusRequest<{
          data: { role: string | null };
        }>(`/users/${user.id}?fields=role`, { token });

        // Check if user has admin role (Directus admin role ID is typically "1")
        const isAdmin = userData.data?.role === "1";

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
