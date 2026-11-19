import "server-only";
import { randomUUID } from "node:crypto";
import { cookies } from "next/headers";

/**
 * Guest identity for the support chat.
 *
 * The storefront has no login requirement for support. A random, unguessable
 * guest key is stored in an httpOnly, SameSite=Lax cookie and echoed to the
 * WordPress REST layer on every request. The server-side ownership check is a
 * simple equality test against the conversation's `onyx_guest_key` meta, so a
 * guest can only read/write their own conversations.
 */

export const GUEST_COOKIE = "onyx_support_guest";
const MAX_AGE = 60 * 60 * 24 * 365; // 1 year
const KEY_PATTERN = /^[a-f0-9-]{36}$/i;
const isProduction = process.env.NODE_ENV === "production";

export function isGuestKey(value: string | null | undefined): value is string {
  return typeof value === "string" && KEY_PATTERN.test(value);
}

export async function readGuestKey(): Promise<string | null> {
  const store = await cookies();
  const value = store.get(GUEST_COOKIE)?.value ?? "";
  return isGuestKey(value) ? value : null;
}

/**
 * Read the guest key or mint a new one. Only call this from a Route Handler
 * (cookie writes are not allowed in Server Components).
 */
export async function getOrCreateGuestKey(): Promise<string> {
  const store = await cookies();
  const existing = store.get(GUEST_COOKIE)?.value ?? "";
  if (isGuestKey(existing)) return existing;

  const key = randomUUID();
  try {
    store.set(GUEST_COOKIE, key, {
      httpOnly: true,
      sameSite: "lax",
      secure: isProduction,
      path: "/",
      maxAge: MAX_AGE,
    });
  } catch {
    // If cookies are read-only in this context the caller still gets a usable
    // key for this request; the browser simply won't persist it.
  }
  return key;
}