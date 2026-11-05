import { NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/api/security";
import { directusRequest } from "@/lib/directus/server";

export async function POST(request: Request) {
  if (!assertSameOrigin(request)) return NextResponse.json({ message: "درخواست نامعتبر است." }, { status: 403 });
  const body = await request.json().catch(() => ({}));
  const token = typeof body?.token === "string" ? body.token.trim() : "";
  const password = typeof body?.password === "string" ? body.password : "";
  if (!token || password.length < 12) {
    return NextResponse.json(
      {
        message: "رمز عبور جدید معتبر نیست.",
        fieldErrors: password.length < 12 ? { password: "رمز عبور باید دست‌کم ۱۲ نویسه باشد." } : { password: "پیوند بازیابی معتبر نیست." },
      },
      { status: 400 },
    );
  }
  try {
    await directusRequest("/auth/password/reset", {
      method: "POST",
      body: { token, password },
      revalidate: 0,
    });
    return NextResponse.json({ message: "رمز عبور با موفقیت به‌روزرسانی شد. اکنون وارد شوید." });
  } catch (error) {
    const status = typeof error === "object" && error !== null && "status" in error ? Number(error.status) : 0;
    if (status === 401 || status === 403) {
      return NextResponse.json({ message: "پیوند بازیابی نامعتبر یا منقضی شده است. دوباره درخواست بازیابی بدهید." }, { status: 400 });
    }
    return NextResponse.json({ message: "به‌روزرسانی رمز عبور ممکن نشد." }, { status: 502 });
  }
}
