import { NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/api/security";
import { isWooCommerce } from "@/lib/woocommerce/env";
import {
  WoocommerceAuthError,
  AuthEndpointUnavailable,
  loginWithWooCommerce,
  setSessionToken,
} from "@/lib/woocommerce/session";
import { DirectusError } from "@/lib/directus/server";
import { loginWithDirectus, setSessionCookies } from "@/lib/directus/session";

export async function POST(request: Request) {
  if (!assertSameOrigin(request)) return NextResponse.json({ message: "درخواست نامعتبر است." }, { status: 403 });
  const body = await request.json().catch(() => null);
  const email = typeof body?.email === "string" ? body.email.trim() : "";
  const password = typeof body?.password === "string" ? body.password : "";
  if (!email || !password) {
    return NextResponse.json({ message: "ایمیل و رمز عبور الزامی است." }, { status: 400 });
  }

  if (isWooCommerce()) {
    try {
      const { token, user } = await loginWithWooCommerce(email, password);
      await setSessionToken(token);
      return NextResponse.json({ user });
    } catch (error) {
      if (error instanceof WoocommerceAuthError && error.status === 401) {
        return NextResponse.json({ message: "ایمیل یا رمز عبور نادرست است." }, { status: 401 });
      }
      if (error instanceof WoocommerceAuthError && error.status === 429) {
        return NextResponse.json({ message: error.message }, { status: 429 });
      }
      if (error instanceof AuthEndpointUnavailable) {
        return NextResponse.json({ message: "سرویس احراز هویت در دسترس نیست." }, { status: 503 });
      }
      return NextResponse.json({ message: "ورود در این لحظه ممکن نشد. بعداً دوباره تلاش کنید." }, { status: 502 });
    }
  }

  try {
    const { accessToken, refreshToken, user } = await loginWithDirectus(email, password);
    await setSessionCookies(accessToken, refreshToken);
    return NextResponse.json({
      user: { id: user.id, email: user.email, firstName: user.first_name ?? "", lastName: user.last_name ?? "" },
    });
  } catch (error) {
    if (error instanceof DirectusError && error.status === 401) {
      return NextResponse.json({ message: "ایمیل یا رمز عبور نادرست است." }, { status: 401 });
    }
    return NextResponse.json({ message: "ورود در این لحظه ممکن نشد. بعداً دوباره تلاش کنید." }, { status: 502 });
  }
}