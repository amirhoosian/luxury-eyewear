import "server-only";
import { cookies } from "next/headers";
import { wordpressInternalUrl } from "./env";

/**
 * WooCommerce/WordPress customer session.
 *
 * Design (mirrors src/lib/directus/session.ts security model):
 * - Next.js stores a JWT in an httpOnly cookie. The JWT is issued by a small
 *   WordPress mu-plugin (see docker/wordpress-mu-plugin/onyx-headless-auth.php)
 *   that authenticates credentials against WordPress core.
 * - All Store API calls that need a customer identity send the JWT back to
 *   WordPress in the `Authorization: Bearer` header. The mu-plugin validates
 *   it and sets the WordPress current user, so the Store API sees a real
 *   session (and issues a Cart-Token + nonce).
 * - No WordPress cookie or consumer secret ever reaches the browser.
 *
 * If the mu-plugin is not installed, auth endpoints fail closed (503) and the
 * storefront stays in guest mode.
 */

export const SESSION_COOKIE = "onyx_at";
const SESSION_MAX_AGE = 60 * 60 * 24 * 7; // 7 days

const isProduction = process.env.NODE_ENV === "production";

export type SessionUser = { id: string; email: string; firstName: string; lastName: string };

function baseCookie() {
  return {
    httpOnly: true,
    sameSite: "lax",
    secure: isProduction,
  } as const;
}

export async function setSessionToken(token: string, maxAge = SESSION_MAX_AGE): Promise<void> {
  const store = await cookies();
  try {
    store.set(SESSION_COOKIE, token, { ...baseCookie(), path: "/", maxAge });
  } catch {
    // Safe: in Server Components / Middleware cookie writes are not allowed;
    // Route Handlers set the cookie on the response instead.
  }
}

export async function clearSessionToken(): Promise<void> {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}

export async function readSessionToken(): Promise<string | null> {
  const store = await cookies();
  return store.get(SESSION_COOKIE)?.value ?? null;
}

type AuthEndpointResponse = {
  token?: string;
  user?: {
    id: string | number;
    email: string;
    first_name?: string | null;
    last_name?: string | null;
  };
  message?: string;
};

async function callAuth<T>(path: string, body?: unknown, method: "GET" | "POST" = "GET"): Promise<T> {
  const url = `${wordpressInternalUrl()}/wp-json/onyx/v1/${path.replace(/^\//, "")}`;
  const response = await fetch(url, {
    method,
    headers: body !== undefined ? { "Content-Type": "application/json", Accept: "application/json" } : { Accept: "application/json" },
    body: body !== undefined ? JSON.stringify(body) : undefined,
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
  }).catch(() => null);

  if (!response) {
    throw new AuthEndpointUnavailable("سرویس احراز هویت در دسترس نیست.");
  }
  const payload = (await response.json().catch(() => null)) as (T & { message?: string }) | null;
  if (!response.ok) {
    throw new WoocommerceAuthError(response.status, payload?.message ?? "احراز هویت ناموفق بود.");
  }
  if (!payload) throw new WoocommerceAuthError(502, "پاسخ نامعتبر از سرویس احراز هویت.");
  return payload as T;
}

export class WoocommerceAuthError extends Error {
  readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = "WoocommerceAuthError";
    this.status = status;
  }
}

export class AuthEndpointUnavailable extends Error {}

function toSessionUser(user: NonNullable<AuthEndpointResponse["user"]>): SessionUser {
  return {
    id: String(user.id),
    email: user.email,
    firstName: user.first_name ?? "",
    lastName: user.last_name ?? "",
  };
}

/** Exchange credentials for a session token + user. Throws WoocommerceAuthError. */
export async function loginWithWooCommerce(
  email: string,
  password: string,
): Promise<{ token: string; user: SessionUser }> {
  const result = await callAuth<AuthEndpointResponse>("login", { email, password }, "POST");
  if (!result.token || !result.user) {
    throw new WoocommerceAuthError(502, "پاسخ نامعتبر از سرویس احراز هویت.");
  }
  return { token: result.token, user: toSessionUser(result.user) };
}

/** Register a new customer; returns a session token + user. */
export async function registerWithWooCommerce(input: {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  phone?: string;
}): Promise<{ token: string; user: SessionUser }> {
  const result = await callAuth<AuthEndpointResponse>(
    "register",
    {
      first_name: input.firstName,
      last_name: input.lastName,
      email: input.email,
      password: input.password,
      phone: input.phone ?? "",
    },
    "POST",
  );
  if (!result.token || !result.user) {
    throw new WoocommerceAuthError(502, "پاسخ نامعتبر از سرویس احراز هویت.");
  }
  return { token: result.token, user: toSessionUser(result.user) };
}

/** Validate a token server-side and return the user (used by /api/auth/me). */
export async function getWooSessionUser(token: string): Promise<SessionUser | null> {
  const url = `${wordpressInternalUrl()}/wp-json/onyx/v1/me`;
  const response = await fetch(url, {
    method: "GET",
    headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
  }).catch(() => null);
  if (!response || !response.ok) return null;
  const payload = (await response.json().catch(() => null)) as AuthEndpointResponse | null;
  return payload?.user ? toSessionUser(payload.user) : null;
}

/** Read the current session user from the cookie (used by /api/auth/me). */
export async function getSessionUser(): Promise<SessionUser | null> {
  const token = await readSessionToken();
  if (!token) return null;
  return getWooSessionUser(token);
}

/** Logout: best-effort server-side revocation + clear cookie. */
export async function logoutWooCommerce(token: string | null): Promise<void> {
  if (token) {
    await callAuth("logout", undefined, "GET").catch(() => undefined);
  }
  await clearSessionToken();
}