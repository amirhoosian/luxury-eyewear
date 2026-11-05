import "server-only";

/**
 * سرویس‌گیرنده سمت سرور برای Directus.
 * کلاینت مرورگر هرگز مستقیماً به Directus وصل نمی‌شود؛ همه درخواست‌ها
 * از طریق کامپوننت‌های سروری و Route Handlerهای همین اپلیکیشن انجام می‌شود.
 */

export const DIRECTUS_URL = (process.env.DIRECTUS_URL ?? "http://127.0.0.1:8055").replace(/\/$/, "");

export { assetUrl } from "./mappers";

export class DirectusError extends Error {
  readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

type RequestOptions = {
  method?: "GET" | "POST" | "PATCH" | "DELETE";
  body?: unknown;
  token?: string | null;
  revalidate?: number;
};

export async function directusRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = "GET", body, token, revalidate = 60 } = options;
  const headers: Record<string, string> = { Accept: "application/json" };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = `Bearer ${token}`;

  let response: Response;
  try {
    response = await fetch(`${DIRECTUS_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: "no-store",
      next: revalidate > 0 ? { revalidate } : undefined,
      signal: AbortSignal.timeout(15000),
    });
  } catch {
    throw new DirectusError(503, "سرویس فروشگاه در دسترس نیست. لطفاً بعداً دوباره تلاش کنید.");
  }

  const payload: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const message =
      payload && typeof payload === "object" && "errors" in payload
        ? (payload as { errors?: { message?: string }[] }).errors?.[0]?.message
        : undefined;
    throw new DirectusError(response.status, message ?? `Directus request failed with status ${response.status}.`);
  }
  return payload as T;
}
