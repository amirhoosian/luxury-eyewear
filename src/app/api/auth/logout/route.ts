import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/api/security";
import { REFRESH_COOKIE, clearSessionCookies, logoutFromDirectus } from "@/lib/directus/session";

export async function POST(request: Request) {
  if (!assertSameOrigin(request)) return NextResponse.json({ message: "درخواست نامعتبر است." }, { status: 403 });
  const store = await cookies();
  const refreshToken = store.get(REFRESH_COOKIE)?.value;
  if (refreshToken) await logoutFromDirectus(refreshToken);
  await clearSessionCookies();
  return NextResponse.json({ ok: true });
}
