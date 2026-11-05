import { NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/api/security";
import { getAccessToken } from "@/lib/directus/session";
import { DirectusError, directusRequest } from "@/lib/directus/server";

/** تغییر رمز عبور کاربر واردشده از طریق /users/me (توکن خود مشتری). */
export async function PATCH(request: Request) {
  if (!assertSameOrigin(request)) return NextResponse.json({ message: "درخواست نامعتبر است." }, { status: 403 });
  const token = await getAccessToken();
  if (!token) return NextResponse.json({ message: "برای تغییر رمز عبور وارد شوید." }, { status: 401 });
  const body = await request.json().catch(() => ({}));
  const password = typeof body?.password === "string" ? body.password : "";
  if (password.length < 12) {
    return NextResponse.json({ message: "رمز عبور باید دست‌کم ۱۲ نویسه باشد." }, { status: 400 });
  }
  try {
    await directusRequest("/users/me", { method: "PATCH", body: { password }, token, revalidate: 0 });
    return NextResponse.json({ message: "رمز عبور با موفقیت تغییر کرد." });
  } catch (error) {
    if (error instanceof DirectusError && error.status === 401) {
      return NextResponse.json({ message: "نشست شما منقضی شده است. دوباره وارد شوید." }, { status: 401 });
    }
    return NextResponse.json({ message: "تغییر رمز عبور ممکن نشد." }, { status: 502 });
  }
}
