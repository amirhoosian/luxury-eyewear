import { NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/api/security";
import { createPublicMessage } from "@/lib/woocommerce/admin/features";
import { isWooCommerce } from "@/lib/woocommerce/env";

/** Public storefront contact form → customer support inbox. */
export async function POST(request: Request) {
  if (!assertSameOrigin(request)) {
    return NextResponse.json({ message: "درخواست نامعتبر است." }, { status: 403 });
  }
  if (!isWooCommerce()) {
    return NextResponse.json({ message: "سیستم پیام‌رسانی فعال نیست." }, { status: 503 });
  }

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const email = typeof body?.email === "string" ? body.email.trim() : "";
  const phone = typeof body?.phone === "string" ? body.phone.trim() : "";
  const subject = typeof body?.subject === "string" ? body.subject.trim() : "";
  const message = typeof body?.message === "string" ? body.message.trim() : "";

  if (!name || !/^\S+@\S+\.\S+$/.test(email) || !subject || !message) {
    return NextResponse.json({ message: "لطفاً نام، ایمیل معتبر، موضوع و متن پیام را وارد کنید." }, { status: 400 });
  }
  if (message.length > 5000) {
    return NextResponse.json({ message: "متن پیام بیش از حد طولانی است." }, { status: 400 });
  }

  try {
    const result = await createPublicMessage({ name, email, phone, subject, body: message });
    return NextResponse.json({ ok: true, id: result.id }, { status: 201 });
  } catch (error) {
    const status = typeof (error as { status?: number }).status === "number" ? (error as { status: number }).status : 502;
    const message = error instanceof Error ? error.message : "ثبت پیام ناموفق بود.";
    return NextResponse.json({ message }, { status: status >= 400 && status < 600 ? status : 502 });
  }
}