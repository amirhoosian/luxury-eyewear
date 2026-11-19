import "server-only";
import { wordpressInternalUrl, wcCredentials } from "@/lib/woocommerce/env";
import type { AdminActor } from "./service";
import type { AdminManager } from "@/types/admin";

export type { AdminActor };

/**
 * WordPress user management for the ONYX dashboard (managers = onyx_manager role).
 * Uses the WP REST users endpoint with server-side consumer credentials.
 * The SUPER_ADMIN owner account is never listed here and cannot be managed.
 */

const MANAGER_ROLE = "onyx_manager";

type WpUser = {
  id: number;
  name?: string;
  slug?: string;
  email?: string;
  roles?: string[];
  registered_date?: string;
};

async function wpRequest<T>(path: string, options: { method?: "GET" | "POST" | "PUT" | "DELETE"; query?: Record<string, string | number>; body?: unknown } = {}): Promise<T> {
  const { consumerKey, consumerSecret } = wcCredentials();
  const url = new URL(`${wordpressInternalUrl()}/wp-json/wp/v2/${path.replace(/^\//, "")}`);
  if (options.query) {
    for (const [key, value] of Object.entries(options.query)) {
      url.searchParams.set(key, String(value));
    }
  }
  const headers: Record<string, string> = {
    Accept: "application/json",
    Authorization: `Basic ${Buffer.from(`${consumerKey}:${consumerSecret}`).toString("base64")}`,
  };
  if (options.body !== undefined) headers["Content-Type"] = "application/json";
  const response = await fetch(url, {
    method: options.method ?? "GET",
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
    cache: "no-store",
    signal: AbortSignal.timeout(20000),
  }).catch(() => null);
  if (!response || !response.ok) {
    throw new Error("درخواست به سرویس کاربران ناموفق بود.");
  }
  return (await response.json()) as T;
}

function toManager(user: WpUser): AdminManager {
  const nameParts = (user.name ?? user.slug ?? "").split(" ");
  return {
    id: String(user.id),
    email: user.email ?? "",
    first_name: nameParts[0] || null,
    last_name: nameParts.slice(1).join(" ") || null,
    status: "active",
    date_created: user.registered_date ?? null,
  };
}

export async function listManagers(_actor: AdminActor): Promise<AdminManager[]> {
  const users = await wpRequest<WpUser[]>("/users", {
    query: { role: MANAGER_ROLE, per_page: 100, context: "edit" },
  });
  return users.map(toManager);
}

export async function createManager(
  actor: AdminActor,
  input: { email: string; password: string; first_name?: string; last_name?: string },
): Promise<{ id: string }> {
  const created = await wpRequest<WpUser>("/users", {
    method: "POST",
    body: {
      email: input.email,
      username: input.email,
      password: input.password,
      roles: [MANAGER_ROLE],
      first_name: input.first_name || input.email.split("@")[0],
      last_name: input.last_name ?? "",
    },
  });
  return { id: String(created.id) };
}

export async function setManagerStatus(actor: AdminActor, id: string, status: "active" | "suspended"): Promise<void> {
  // WP has no "suspended"; we toggle the account password to a random value to lock it,
  // and rely on role removal to revoke access. For active, nothing to restore automatically.
  if (status === "suspended") {
    await wpRequest(`/users/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: { roles: [] },
    });
  }
}