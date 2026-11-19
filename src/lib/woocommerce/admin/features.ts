import "server-only";
import { wordpressInternalUrl } from "@/lib/woocommerce/env";
import type {
  AdminAnnouncement,
  AdminMessage,
  AdminMessageListPage,
  TelegramSettings,
  TelegramTestResult,
} from "@/types/admin";

/**
 * Client for the custom `onyx/v1` WordPress REST namespace
 * (see docker/wordpress-mu-plugins/onyx-admin-features.php).
 *
 * Admin calls authenticate with the owner's `onyx_at` JWT as a Bearer token;
 * WordPress resolves the user and enforces `manage_options`.
 * Public calls (announcement listing, message creation) need no token.
 */

export class OnyxRestError extends Error {
  readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = "OnyxRestError";
    this.status = status;
  }
}

type RequestOptions = {
  method?: "GET" | "POST" | "PATCH" | "DELETE";
  body?: unknown;
  token?: string | null;
};

async function onyxRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = "GET", body, token } = options;
  const headers: Record<string, string> = { Accept: "application/json" };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(`${wordpressInternalUrl()}/wp-json/onyx/v1${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
    signal: AbortSignal.timeout(20000),
  }).catch(() => null);

  if (!response) throw new OnyxRestError(503, "سرویس مدیریت در دسترس نیست.");
  const payload = (await response.json().catch(() => null)) as (T & { message?: string }) | null;
  if (!response.ok) {
    throw new OnyxRestError(response.status, payload?.message ?? "درخواست ناموفق بود.");
  }
  if (!payload) throw new OnyxRestError(502, "پاسخ نامعتبر از سرور.");
  return payload as T;
}

/* -------------------------------- messages -------------------------------- */

export async function listMessages(
  token: string,
  params: { status?: string; search?: string; page?: number; perPage?: number } = {},
): Promise<AdminMessageListPage> {
  const query = new URLSearchParams();
  if (params.status) query.set("status", params.status);
  if (params.search?.trim()) query.set("search", params.search.trim());
  if (params.page) query.set("page", String(params.page));
  if (params.perPage) query.set("per_page", String(params.perPage));
  const suffix = query.toString() ? `?${query.toString()}` : "";
  return onyxRequest<AdminMessageListPage>(`/messages${suffix}`, { token });
}

export async function getMessage(token: string, id: string): Promise<AdminMessage> {
  return onyxRequest<AdminMessage>(`/messages/${encodeURIComponent(id)}`, { token });
}

export async function updateMessage(
  token: string,
  id: string,
  patch: { status?: string; assignee?: number | string | null; read?: boolean },
): Promise<AdminMessage> {
  return onyxRequest<AdminMessage>(`/messages/${encodeURIComponent(id)}`, {
    method: "PATCH",
    token,
    body: patch,
  });
}

export async function replyMessage(token: string, id: string, body: string): Promise<AdminMessage> {
  return onyxRequest<AdminMessage>(`/messages/${encodeURIComponent(id)}/reply`, {
    method: "POST",
    token,
    body: { body },
  });
}

export async function createPublicMessage(input: {
  name: string;
  email: string;
  phone?: string;
  subject: string;
  body: string;
}): Promise<{ ok: boolean; id: string }> {
  return onyxRequest<{ ok: boolean; id: string }>("/messages", { method: "POST", body: input });
}

/* ------------------------------ announcements ----------------------------- */

export type AnnouncementInput = {
  title: string;
  message: string;
  image?: string | null;
  link?: string | null;
  link_text?: string | null;
  priority?: number;
  style?: "default" | "urgent" | "promo";
  published?: boolean;
  starts_at?: string | null;
  ends_at?: string | null;
};

export async function listPublicAnnouncements(): Promise<AdminAnnouncement[]> {
  const result = await onyxRequest<{ announcements: AdminAnnouncement[] }>("/announcements");
  return result.announcements ?? [];
}

export async function listAllAnnouncements(token: string): Promise<AdminAnnouncement[]> {
  const result = await onyxRequest<{ announcements: AdminAnnouncement[] }>("/announcements/all", { token });
  return result.announcements ?? [];
}

export async function createAnnouncement(token: string, input: AnnouncementInput): Promise<AdminAnnouncement> {
  return onyxRequest<AdminAnnouncement>("/announcements", { method: "POST", token, body: input });
}

export async function updateAnnouncement(
  token: string,
  id: string,
  patch: Partial<AnnouncementInput>,
): Promise<AdminAnnouncement> {
  return onyxRequest<AdminAnnouncement>(`/announcements/${encodeURIComponent(id)}`, {
    method: "PATCH",
    token,
    body: patch,
  });
}

export async function deleteAnnouncement(token: string, id: string): Promise<void> {
  await onyxRequest<{ deleted: boolean }>(`/announcements/${encodeURIComponent(id)}`, {
    method: "DELETE",
    token,
  });
}

/* ------------------------------ brand video ------------------------------- */

export type BrandVideoSettings = {
  enabled: boolean;
  title: string;
  description: string;
  video_url: string;
  poster_url: string;
  updated_at: string | null;
  is_default: boolean;
};

export async function getBrandVideoSettings(token: string): Promise<BrandVideoSettings> {
  return onyxRequest<BrandVideoSettings>("/settings/brand-video", { token });
}

export async function saveBrandVideoSettings(
  token: string,
  input: Record<string, unknown>,
): Promise<BrandVideoSettings> {
  return onyxRequest<BrandVideoSettings>("/settings/brand-video", {
    method: "POST",
    token,
    body: input,
  });
}

/* -------------------------------- telegram -------------------------------- */

export async function getTelegramSettings(token: string): Promise<TelegramSettings> {
  return onyxRequest<TelegramSettings>("/settings/telegram", { token });
}

export async function saveTelegramToken(token: string, value: string): Promise<TelegramSettings> {
  return onyxRequest<TelegramSettings>("/settings/telegram", {
    method: "POST",
    token,
    body: { action: "save", token: value },
  });
}

export async function toggleTelegram(token: string, enabled: boolean): Promise<TelegramSettings> {
  return onyxRequest<TelegramSettings>("/settings/telegram", {
    method: "POST",
    token,
    body: { action: "toggle", enabled },
  });
}

export async function testTelegram(token: string): Promise<TelegramTestResult> {
  return onyxRequest<TelegramTestResult>("/settings/telegram", {
    method: "POST",
    token,
    body: { action: "test" },
  });
}