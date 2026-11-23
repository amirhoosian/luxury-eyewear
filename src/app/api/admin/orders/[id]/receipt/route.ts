import { NextResponse } from "next/server";
import { backendErrorResponse, guardAdmin, jsonError } from "@/lib/admin/routes";
import { isWooCommerce, wordpressInternalUrl } from "@/lib/woocommerce/env";
import { readSessionToken } from "@/lib/woocommerce/session";

type RouteContext = { params: Promise<{ id: string }> };

/**
 * Private receipt streaming for administrators. The file never lives in the
 * public WordPress uploads directory; WordPress checks the admin capability and
 * the Next.js route checks the ONYX admin session before forwarding.
 */
export async function GET(request: Request, context: RouteContext) {
  const guard = await guardAdmin(request);
  if (guard.error) return guard.error;
  if (!isWooCommerce()) return jsonError(404, "رسید پرداخت در این نسخه پشتیبانی نمی‌شود.");

  const { id } = await context.params;
  if (!/^\d+$/.test(id)) return jsonError(400, "شناسهٔ سفارش نامعتبر است.");
  const token = await readSessionToken();
  if (!token) return jsonError(401, "برای این عملیات باید وارد حساب شوید.");

  const payment = new URL(request.url).searchParams.get("payment");
  const target = new URL(`${wordpressInternalUrl()}/wp-json/onyx/v1/orders/${id}/receipt`);
  if (payment) target.searchParams.set("payment", payment);

  try {
    const upstream = await fetch(target, {
      headers: { Authorization: `Bearer ${token}`, Accept: "*/*" },
      cache: "no-store",
      signal: AbortSignal.timeout(20000),
    });
    if (!upstream.ok) {
      const payload: unknown = await upstream.json().catch(() => null);
      return NextResponse.json(payload ?? { message: "خواندن رسید پرداخت ممکن نشد." }, { status: upstream.status });
    }
    const headers = new Headers();
    headers.set("Content-Type", upstream.headers.get("content-type") ?? "application/octet-stream");
    headers.set("Content-Disposition", upstream.headers.get("content-disposition") ?? "inline");
    headers.set("Cache-Control", "private, no-store");
    headers.set("X-Content-Type-Options", "nosniff");
    return new NextResponse(upstream.body, { status: 200, headers });
  } catch (error) {
    return backendErrorResponse(error);
  }
}
