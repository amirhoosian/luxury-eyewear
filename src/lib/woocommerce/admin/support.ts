import "server-only";
import { wordpressInternalUrl } from "@/lib/woocommerce/env";
import type {
  SupportConversation,
  SupportConversationListPage,
  SupportConversationSummary,
} from "@/types/support";

/**
 * Client for the `onyx/v1` support-chat endpoints added to the WordPress
 * mu-plugin (`docker/wordpress-mu-plugins/onyx-admin-features.php`).
 *
 * Public calls pass the guest key (read from the httpOnly cookie by the Route
 * Handler) so WordPress can enforce per-guest ownership. Admin calls pass the
 * owner's `onyx_at` JWT as a Bearer token.
 */

export class SupportRestError extends Error {
  readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = "SupportRestError";
    this.status = status;
  }
}

type SupportRequestOptions = {
  method?: "GET" | "POST" | "PATCH";
  body?: unknown;
  token?: string | null;
  guestKey?: string | null;
};

async function supportRequest<T>(path: string, options: SupportRequestOptions = {}): Promise<T> {
  const { method = "GET", body, token, guestKey } = options;
  const url = new URL(`${wordpressInternalUrl()}/wp-json/onyx/v1${path}`);
  if (guestKey) url.searchParams.set("guest_key", guestKey);

  const headers: Record<string, string> = { Accept: "application/json" };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(url, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
    signal: AbortSignal.timeout(20000),
  }).catch(() => null);

  if (!response) throw new SupportRestError(503, "سرویس پشتیبانی در دسترس نیست.");
  const payload = (await response.json().catch(() => null)) as (T & { message?: string }) | null;
  if (!response.ok) {
    throw new SupportRestError(response.status, payload?.message ?? "درخواست ناموفق بود.");
  }
  if (!payload) throw new SupportRestError(502, "پاسخ نامعتبر از سرور.");
  return payload as T;
}

/* ------------------------------ guest (public) ----------------------------- */

export type SupportConversationInput = {
  department: string;
  name: string;
  phone?: string;
  body: string;
};

export function listGuestConversations(guestKey: string) {
  return supportRequest<{ conversations: SupportConversationSummary[] }>("/support/conversations", {
    guestKey,
  });
}

export function createGuestConversation(guestKey: string, input: SupportConversationInput) {
  return supportRequest<SupportConversation>("/support/conversations", {
    method: "POST",
    guestKey,
    body: input,
  });
}

export function getGuestConversation(guestKey: string, id: string) {
  return supportRequest<SupportConversation>(`/support/conversations/${encodeURIComponent(id)}`, {
    guestKey,
  });
}

export function postGuestMessage(guestKey: string, id: string, body: string) {
  return supportRequest<SupportConversation>(
    `/support/conversations/${encodeURIComponent(id)}/messages`,
    { method: "POST", guestKey, body: { body } },
  );
}

export function closeGuestConversation(guestKey: string, id: string) {
  return supportRequest<SupportConversation>(
    `/support/conversations/${encodeURIComponent(id)}/close`,
    { method: "POST", guestKey },
  );
}

/* -------------------------------- admin ---------------------------------- */

export type SupportAdminListParams = {
  status?: string;
  department?: string;
  search?: string;
  page?: number;
  perPage?: number;
};

export function listSupportConversations(token: string, params: SupportAdminListParams = {}) {
  const query = new URLSearchParams();
  if (params.status) query.set("status", params.status);
  if (params.department) query.set("department", params.department);
  if (params.search?.trim()) query.set("search", params.search.trim());
  if (params.page) query.set("page", String(params.page));
  if (params.perPage) query.set("per_page", String(params.perPage));
  const suffix = query.toString() ? `?${query.toString()}` : "";
  return supportRequest<SupportConversationListPage>(`/admin/support/conversations${suffix}`, { token });
}

export function getSupportConversation(token: string, id: string) {
  return supportRequest<SupportConversation>(`/admin/support/conversations/${encodeURIComponent(id)}`, {
    token,
  });
}

export function replySupportConversation(token: string, id: string, body: string) {
  return supportRequest<SupportConversation>(
    `/admin/support/conversations/${encodeURIComponent(id)}/reply`,
    { method: "POST", token, body: { body } },
  );
}

export function updateSupportConversation(
  token: string,
  id: string,
  patch: { status?: string; assignee?: number | null },
) {
  return supportRequest<SupportConversation>(`/admin/support/conversations/${encodeURIComponent(id)}`, {
    method: "PATCH",
    token,
    body: patch,
  });
}