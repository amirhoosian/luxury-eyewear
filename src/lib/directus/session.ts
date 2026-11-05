import "server-only";
import { cookies } from "next/headers";
import { DIRECTUS_URL, DirectusError, directusRequest } from "./server";
import type { DirectusAuthResponse, DirectusUser } from "./types";

export const ACCESS_COOKIE = "nava_at";
export const REFRESH_COOKIE = "nava_rt";
const ACCESS_MAX_AGE = 60 * 14; // کمی کمتر از عمر توکن دسترسی (۱۵ دقیقه در Directus)
const REFRESH_MAX_AGE = 60 * 60 * 24 * 7;

const isProduction = process.env.NODE_ENV === "production";

export async function setSessionCookies(accessToken: string, refreshToken: string, accessMaxAge = ACCESS_MAX_AGE): Promise<void> {
  const store = await cookies();
  const base = {
    httpOnly: true,
    sameSite: "lax",
    secure: isProduction,
  } as const;
  store.set(ACCESS_COOKIE, accessToken, { ...base, path: "/", maxAge: accessMaxAge });
  store.set(REFRESH_COOKIE, refreshToken, { ...base, path: "/", maxAge: REFRESH_MAX_AGE });
}

export async function clearSessionCookies(): Promise<void> {
  const store = await cookies();
  store.delete(ACCESS_COOKIE);
  store.delete(REFRESH_COOKIE);
}

async function readCookie(name: string): Promise<string | null> {
  const store = await cookies();
  return store.get(name)?.value ?? null;
}

export type SessionUser = { id: string; email: string; firstName: string; lastName: string };

async function fetchMe(token: string): Promise<DirectusUser> {
  const result = await directusRequest<{ data: DirectusUser }>("/users/me", {
    token,
    revalidate: 0,
  });
  return result.data;
}

/** نشست فعلی را می‌خواند و در صورت انقضای توکن، آن را تازه می‌کند (فقط داخل Route Handler). */
export async function getSessionUser(): Promise<SessionUser | null> {
  const accessToken = await readCookie(ACCESS_COOKIE);
  const refreshToken = await readCookie(REFRESH_COOKIE);
  if (accessToken) {
    try {
      const user = await fetchMe(accessToken);
      return toSessionUser(user);
    } catch (error) {
      if (!(error instanceof DirectusError) || error.status !== 401) return null;
    }
  }
  if (!refreshToken) return null;
  try {
    const refreshed = await directusRequest<DirectusAuthResponse>("/auth/refresh", {
      method: "POST",
      body: { refresh_token: refreshToken, mode: "json" },
      revalidate: 0,
    });
    await setSessionCookies(refreshed.data.access_token, refreshed.data.refresh_token);
    return toSessionUser(await fetchMe(refreshed.data.access_token));
  } catch {
    await clearSessionCookies();
    return null;
  }
}

function toSessionUser(user: DirectusUser): SessionUser {
  return {
    id: user.id,
    email: user.email,
    firstName: user.first_name ?? "",
    lastName: user.last_name ?? "",
  };
}

/** توکن دسترسی معتبر برای فراخوانی اکستنشن تجاری؛ در صورت انقضا تازه می‌شود. */
export async function getAccessToken(): Promise<string | null> {
  const accessToken = await readCookie(ACCESS_COOKIE);
  if (accessToken) {
    try {
      await fetchMe(accessToken);
      return accessToken;
    } catch (error) {
      if (!(error instanceof DirectusError) || error.status !== 401) return null;
    }
  }
  const refreshToken = await readCookie(REFRESH_COOKIE);
  if (!refreshToken) return null;
  try {
    const refreshed = await directusRequest<DirectusAuthResponse>("/auth/refresh", {
      method: "POST",
      body: { refresh_token: refreshToken, mode: "json" },
      revalidate: 0,
    });
    await setSessionCookies(refreshed.data.access_token, refreshed.data.refresh_token);
    return refreshed.data.access_token;
  } catch {
    await clearSessionCookies();
    return null;
  }
}

export async function loginWithDirectus(email: string, password: string): Promise<{ accessToken: string; refreshToken: string; user: DirectusUser }> {
  const result = await directusRequest<DirectusAuthResponse>("/auth/login", {
    method: "POST",
    body: { email, password, mode: "json" },
    revalidate: 0,
  });
  const user = await fetchMe(result.data.access_token);
  return { accessToken: result.data.access_token, refreshToken: result.data.refresh_token, user };
}

export async function logoutFromDirectus(refreshToken: string): Promise<void> {
  await fetch(`${DIRECTUS_URL}/auth/logout`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ refresh_token: refreshToken }),
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  }).catch(() => undefined);
}
