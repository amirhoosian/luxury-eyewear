import { NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/api/security";
import { getAccessToken } from "@/lib/directus/session";
import { DIRECTUS_URL } from "@/lib/directus/server";

/**
 * پیشکار احراز هویت‌شده برای اکستنشن eyewear-commerce.
 * توکن دسترسی مشتری فقط در همین لایه سروری استفاده و به مرورگر داده نمی‌شود؛
 * در پاسخ ۴۰۱ توکن تازه شده و درخواست یک‌بار تکرار می‌شود.
 */

type RouteContext = { params: Promise<{ path?: string[] }> };

const FORWARDED_METHODS = ["GET", "POST", "PATCH", "DELETE"] as const;

async function handle(request: Request, context: RouteContext): Promise<NextResponse> {
  const method = request.method.toUpperCase();
  if (!FORWARDED_METHODS.includes(method as (typeof FORWARDED_METHODS)[number])) {
    return NextResponse.json({ message: "روش درخواست پشتیبانی نمی‌شود." }, { status: 405 });
  }
  if (method !== "GET" && !assertSameOrigin(request)) {
    return NextResponse.json({ message: "درخواست نامعتبر است." }, { status: 403 });
  }

  const token = await getAccessToken();
  if (!token) return NextResponse.json({ message: "برای این عملیات باید وارد حساب شوید." }, { status: 401 });

  const { path } = await context.params;
  const suffix = (path ?? []).join("/");
  const incoming = new URL(request.url);
  const target = `${DIRECTUS_URL}/eyewear-commerce${suffix ? `/${suffix}` : ""}${incoming.search}`;

  const forward = async (accessToken: string) => {
    const headers: Record<string, string> = { Authorization: `Bearer ${accessToken}`, Accept: "application/json" };
    const bodyText = method === "GET" ? undefined : await request.text();
    if (bodyText !== undefined) headers["Content-Type"] = "application/json";
    const idempotencyKey = request.headers.get("idempotency-key");
    if (idempotencyKey) headers["Idempotency-Key"] = idempotencyKey;
    const response = await fetch(target, {
      method,
      headers,
      body: bodyText,
      cache: "no-store",
      signal: AbortSignal.timeout(20000),
    });
    return response;
  };

  let response = await forward(token);
  if (response.status === 401) {
    // توکن منقضی شده؛ getAccessToken در فراخوانی بعدی آن را تازه می‌کند.
    const refreshed = await getAccessToken();
    if (refreshed) response = await forward(refreshed);
  }

  const payload: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const message =
      payload && typeof payload === "object" && "errors" in payload
        ? (payload as { errors?: { message?: string }[] }).errors?.[0]?.message
        : undefined;
    return NextResponse.json({ message: message ?? "درخواست فروشگاه ناموفق بود." }, { status: response.status });
  }
  return NextResponse.json(payload);
}

export const GET = handle;
export const POST = handle;
export const PATCH = handle;
export const DELETE = handle;
