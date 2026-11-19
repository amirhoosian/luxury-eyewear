import "server-only";
import { cookies } from "next/headers";
import { SESSION_COOKIE, getWooSessionUser } from "@/lib/woocommerce/session";
import { wordpressInternalUrl } from "@/lib/woocommerce/env";

/**
 * WooCommerce-backed admin authorization.
 *
 * Resolution is fully server-side and mirrors the Directus admin model:
 * - The customer session JWT (onyx_at) identifies the WordPress user.
 * - The user's WordPress roles decide admin access: `administrator`
 *   (our SUPER_ADMIN) or a custom `onyx_manager` role.
 * - SUPER_ADMIN is unrestricted; no other role may modify the owner.
 *
 * The actual role check hits WordPress (authoritative), never a browser claim.
 */

export type WooAdminRole = "super_admin" | "manager";

export type WooAdminContext = {
  role: WooAdminRole;
  userId: string;
  email: string;
  name: string;
  /** WordPress roles (for display). */
  wpRoles: string[];
};

export type WooAdminAccess =
  | { state: "admin"; context: WooAdminContext }
  | { state: "authenticated" }
  | { state: "guest" };

type MeResponse = {
  id?: number;
  name?: string;
  slug?: string;
  email?: string;
  roles?: string[];
};

const MANAGER_ROLE = "onyx_manager";

async function fetchCurrentWpUser(token: string): Promise<MeResponse | null> {
  const url = `${wordpressInternalUrl()}/wp-json/wp/v2/users/me?context=edit`;
  const response = await fetch(url, {
    method: "GET",
    headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
  }).catch(() => null);
  if (!response) return null;
  if (response.status === 401 || response.status === 403) return null;
  if (!response.ok) return null;
  return (await response.json().catch(() => null)) as MeResponse | null;
}

export async function getWooAdminAccess(tokenOverride?: string | null): Promise<WooAdminAccess> {
  let token: string | undefined;
  if (tokenOverride === undefined) {
    const store = await cookies();
    token = store.get(SESSION_COOKIE)?.value;
  } else {
    token = tokenOverride ?? undefined;
  }
  if (!token) return { state: "guest" };

  const user = await getWooSessionUser(token);
  if (!user) return { state: "guest" };

  const me = await fetchCurrentWpUser(token);
  const wpRoles = me?.roles ?? [];
  const isSuperAdmin = wpRoles.includes("administrator");
  const isManager = wpRoles.includes(MANAGER_ROLE);

  if (!isSuperAdmin && !isManager) {
    return { state: "authenticated" };
  }

  const name = me?.name || [user.firstName, user.lastName].filter(Boolean).join(" ") || me?.slug || user.email;
  return {
    state: "admin",
    context: {
      role: isSuperAdmin ? "super_admin" : "manager",
      userId: me?.id ? String(me.id) : user.id,
      email: me?.email ?? user.email,
      name,
      wpRoles,
    },
  };
}

/** Convenience: current admin context or null. */
export async function getWooAdminContext(): Promise<WooAdminContext | null> {
  const access = await getWooAdminAccess();
  return access.state === "admin" ? access.context : null;
}

export function isSuperAdmin(context: WooAdminContext): boolean {
  return context.role === "super_admin";
}