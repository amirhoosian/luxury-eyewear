import { NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/api/security";
import { directusRequest } from "@/lib/directus/server";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request: Request) {
  if (!assertSameOrigin(request)) return NextResponse.json({ message: "درخواست نامعتبر است." }, { status: 403 });
  const body = await request.json().catch(() => ({}));
  const email = typeof body?.email === "string" ? body.email.trim() : "";
  if (!EMAIL_PATTERN.test(email)) {
    return NextResponse.json({ message: "قالب ایمیل معتبر نیست.", fieldErrors: { email: "قالب ایمیل معتبر نیست." } }, { status: 400 });
  }
  try {
    await directusRequest("/auth/password/request", {
      method: "POST",
      body: { email },
      revalidate: 0,
    });
    return NextResponse.json({ message: "اگر این ایمیل در سیستم ثبت شده باشد، پیام بازیابی ارسال می‌شود." });
  } catch (error) {
    const status = typeof error === "object" && error !== null && "status" in error ? Number(error.status) : 0;
    if (status === 400) {
      // Directus برای ایمیل ناموجود هم همین پاسخ را می‌دهد؛ از افشای وجود حساب جلوگیری می‌کنیم.
      return NextResponse.json({ message: "اگر این ایمیل در سیستم ثبت شده باشد، پیام بازیابی ارسال می‌شود." });
    }
    return NextResponse.json(
      { message: "ارسال پیام بازیابی ممکن نشد؛ سرویس ایمیل فروشگاه ممکن است هنوز پیکربندی نشده باشد." },
      { status: 502 },
    );
  }
}
