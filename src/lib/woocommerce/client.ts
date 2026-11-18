import "server-only";
import { wcApiBase, wcCredentials } from "./env";

/**
 * Minimal wc/v3 (WooCommerce REST API v3) client.
 *
 * Authenticated server-side with consumer key/secret over the internal
 * WordPress URL. This is the admin/ops surface (products CRUD, variations,
 * coupons, shipping, orders). Customer-facing cart/checkout use the Store API
 * instead (see ./storeApi.ts).
 *
 * No secret ever leaves the server; callers get already-parsed JSON.
 */

export class WcApiError extends Error {
  readonly status: number;
  readonly code?: string;
  constructor(status: number, message: string, code?: string) {
    super(message);
    this.name = "WcApiError";
    this.status = status;
    this.code = code;
  }
}

type RequestOptions = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  /** Query params; null/undefined values are dropped. */
  query?: Record<string, string | number | boolean | undefined | null>;
  body?: unknown;
  /** Per-request timeout in ms (default 20s). */
  timeoutMs?: number;
  /** Cache revalidate window in seconds for GETs (0 = no-store). */
  revalidate?: number;
};

function buildUrl(path: string, query?: RequestOptions["query"]): string {
  const url = new URL(`${wcApiBase()}${path.startsWith("/") ? path : `/${path}`}`);
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value === undefined || value === null || value === "") continue;
      url.searchParams.set(key, String(value));
    }
  }
  return url.toString();
}

export async function wcRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = "GET", query, body, timeoutMs = 20000, revalidate = 0 } = options;
  const { consumerKey, consumerSecret } = wcCredentials();

  const url = new URL(buildUrl(path, query));
  // wc/v3 accepts auth via query string (key + secret).
  url.searchParams.set("consumer_key", consumerKey);
  url.searchParams.set("consumer_secret", consumerSecret);

  const headers: Record<string, string> = { Accept: "application/json" };
  if (body !== undefined) headers["Content-Type"] = "application/json";

  let response: Response;
  try {
    response = await fetch(url, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: "no-store",
      next: revalidate > 0 ? { revalidate } : undefined,
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch {
    throw new WcApiError(503, "سرویس فروشگاه در دسترس نیست. لطفاً بعداً دوباره تلاش کنید.");
  }

  const payload: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const message = extractMessage(payload) ?? `WooCommerce request failed (${response.status}).`;
    throw new WcApiError(response.status, message, extractCode(payload));
  }
  return payload as T;
}

function extractMessage(payload: unknown): string | undefined {
  if (payload && typeof payload === "object") {
    const record = payload as Record<string, unknown>;
    if (typeof record.message === "string") return record.message;
    if (typeof record.error === "string") return record.error;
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

/** Total pages/headers helper for paginated wc/v3 list endpoints. */
export function totalPagesFrom(response: Response): number {
  const header = response.headers.get("X-WP-TotalPages");
  const parsed = header ? Number(header) : NaN;
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
}