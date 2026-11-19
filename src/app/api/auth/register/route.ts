import { NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/api/security";
import { isWooCommerce } from "@/lib/woocommerce/env";
import {
  AuthEndpointUnavailable,
  WoocommerceAuthError,
  registerWithWooCommerce,
  setSessionToken,
} from "@/lib/woocommerce/session";
import { directusRequest } from "@/lib/directus/server";

type RegisterBody = {
  first_name?: string;
  last_name?: string;
  email?: string;
  password?: string;
  phone?: string;
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request: Request) {
  if (!assertSameOrigin(request)) return NextResponse.json({ message: "درخواست نامعتبر است." }, { status: 403 });
  const body: RegisterBody = await request.json().catch(() => ({}));
  const firstName = (body.first_name ?? "").trim();
  const lastName = (body.last_name ?? "").trim();
  const email = (body.email ?? "").trim();
  const password = body.password ?? "";

  const fieldErrors: Record<string, string> = {};
  if (!firstName) fieldErrors.first_name = "نام را وارد کنید.";
  if (!lastName) fieldErrors.last_name = "نام خانوادگی را وارد کنید.";
  if (!EMAIL_PATTERN.test(email)) fieldErrors.email = "قالب ایمیل معتبر نیست.";
  if (password.length < 12) fieldErrors.password = "رمز عبور باید دست‌کم ۱۲ نوبه باشد.";
  if (Object.keys(fieldErrors).length > 0) {
    return NextResponse.json({ message: "لطفاً خطاهای فرم را برطرف کنید.", fieldErrors }, { status: 400 });
  }

  if (isWooCommerce()) {
    try {
      const { token, user } = await registerWithWooCommerce({
        firstName,
        lastName,
        email,
        password,
        phone: (body.phone ?? "").trim(),
      });
      await setSessionToken(token);
      return NextResponse.json({ user });
    } catch (error) {
      if (error instanceof WoocommerceAuthError && error.status === 409) {
        return NextResponse.json({ message: "با این ایمیل قبلاً حساب ساخته شده است.", fieldErrors: { email: "این ایمیل قبلاً ثبت شده است." } }, { status: 409 });
      }
      if (error instanceof WoocommerceAuthError && error.status === 429) {
        return NextResponse.json({ message: error.message }, { status: 429 });
      }
      if (error instanceof WoocommerceAuthError && error.status === 400) {
        return NextResponse.json({ message: "اطلاعات ثبت‌نام معتبر نیست." }, { status: 400 });
      }
      if (error instanceof AuthEndpointUnavailable) {
        return NextResponse.json({ message: "سرویس احراز هویت در دسترس نیست." }, { status: 503 });
      }
      return NextResponse.json({ message: "ثبت‌نام در این لحظه ممکن نشد. بعداً دوباره تلاش کنید." }, { status: 502 });
    }
  }

  try {
    const result = await directusRequest<{ data: { id: string; email: string } }>("/eyewear-commerce/register", {
      method: "POST",
      body: { first_name: firstName, last_name: lastName, email, password, phone: (body.phone ?? "").trim() },
      revalidate: 0,
    });
    return NextResponse.json({ user: { id: result.data.id, email: result.data.email } });
  } catch (error) {
    const status = typeof error === "object" && error !== null && "status" in error ? Number(error.status) : 502;
    if (status === 409) {
      return NextResponse.json({ message: "با این ایمیل قبلاً حساب ساخته شده است.", fieldErrors: { email: "این ایمیل قبلاً ثبت شده است." } }, { status: 409 });
    }
    if (status === 400) {
      return NextResponse.json({ message: "اطلاعات ثبت‌نام معتبر نیست." }, { status: 400 });
    }
    if (status === 503) {
      return NextResponse.json({ message: "ثبت‌نام مشتریان هنوز روی فروشگاه فعال نشده است." }, { status: 503 });
    }
    return NextResponse.json({ message: "ثبت‌نام در این لحظه ممکن نشد. بعداً دوباره تلاش کنید." }, { status: 502 });
  }
}