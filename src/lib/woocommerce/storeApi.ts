import "server-only";
import { storeApiBase } from "./env";

/**
 * Minimal WooCommerce Store API client (public, customer-facing).
 *
 * The Store API (/wp-json/wc/store/v1) is the headless storefront surface:
 * products, cart, checkout. Guest carts are tracked with a `Cart-Token`
 * returned in the response headers; callers (Next.js route handlers) persist
 * it in an httpOnly cookie and echo it back on subsequent calls.
 *
 * Authenticated sessions additionally send a WordPress `Nonce` header; the
 * caller supplies it (obtained server-side from the WP session). See
 * ./session.ts for the session/nonce lifecycle.
 */

export class StoreApiError extends Error {
  readonly status: number;
  readonly code?: string;
  constructor(status: number, message: string, code?: string) {
    super(message);
    this.name = "StoreApiError";
    this.status = status;
    this.code = code;
  }
}

type RequestOptions = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  query?: Record<string, string | number | boolean | undefined | null>;
  body?: unknown;
  /** Cart-Token cookie value for guest carts. */
  cartToken?: string | null;
  /** WordPress REST nonce for authenticated Store API calls. */
  nonce?: string | null;
  timeoutMs?: number;
  revalidate?: number;
};

export type StoreApiResponse<T> = {
  data: T;
  /** Cart-Token to persist (present when the API rotates the guest cart). */
  cartToken?: string | null;
  /** Total pages for paginated list endpoints. */
  totalPages?: number;
  /** Total items for paginated list endpoints. */
  totalItems?: number;
};

function buildUrl(path: string, query?: RequestOptions["query"]): string {
  const url = new URL(`${storeApiBase()}${path.startsWith("/") ? path : `/${path}`}`);
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value === undefined || value === null || value === "") continue;
      url.searchParams.set(key, String(value));
    }
  }
  return url.toString();
}

export async function storeApiRequest<T>(path: string, options: RequestOptions = {}): Promise<StoreApiResponse<T>> {
  const { method = "GET", query, body, cartToken, nonce, timeoutMs = 20000, revalidate = 0 } = options;

  const headers: Record<string, string> = { Accept: "application/json" };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (cartToken) headers["Cart-Token"] = cartToken;
  if (nonce) headers["Nonce"] = nonce;

  let response: Response;
  try {
    response = await fetch(buildUrl(path, query), {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: "no-store",
      next: revalidate > 0 ? { revalidate } : undefined,
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch {
    throw new StoreApiError(503, "سرویس فروشگاه در دسترس نیست. لطفاً بعداً دوباره تلاش کنید.");
  }

  const payload: unknown = await response.json().catch(() => null);
  const nextCartToken = response.headers.get("Cart-Token");
  const totalPages = parseHeader(response.headers.get("X-WP-TotalPages"));
  const totalItems = parseHeader(response.headers.get("X-WP-Total"));

  if (!response.ok) {
    const message = extractMessage(payload) ?? `Store API request failed (${response.status}).`;
    throw new StoreApiError(response.status, message, extractCode(payload));
  }

  return {
    data: payload as T,
    cartToken: nextCartToken ?? null,
    totalPages,
    totalItems,
  };
}

function parseHeader(value: string | null): number | undefined {
  if (!value) return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : undefined;
}

function extractMessage(payload: unknown): string | undefined {
  if (payload && typeof payload === "object") {
    const record = payload as Record<string, unknown>;
    if (typeof record.message === "string") return record.message;
  }
  return undefined;
}

function extractCode(payload: unknown): string | undefined {
  if (payload && typeof payload === "object") {
    const record = payload as Record<string, unknown>;
    if (typeof record.code === "string") return record.code;
  }
  return undefined;
}