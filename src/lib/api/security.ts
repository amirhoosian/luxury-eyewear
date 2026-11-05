import "server-only";

/** دفاع سبک CSRF برای Route Handlerهای تغییر وضعیت؛ درخواست‌های هم‌مبدأ مجازند. */
export function assertSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  try {
    return new URL(origin).host === request.headers.get("host");
  } catch {
    return false;
  }
}
