"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, type FormEvent, useState } from "react";
import Field from "@/components/auth/Field";
import PasswordField from "@/components/auth/PasswordField";
import { getAdminSession } from "@/services/admin";
import { requestLogin } from "@/services/auth";
import { ArrowUpRight, ShieldWarning } from "@phosphor-icons/react";

/**
 * ورود مخصوص پنل مدیریت: ابتدا نشست با /api/auth/login ساخته می‌شود، سپس
 * نقش کاربر از /api/admin/session (بررسی سمت سرور) خوانده می‌شود؛ ورود
 * مشتری عادی به پنل راه ندارد و پیام رد دسترسی می‌بیند.
 */
function AdminLoginFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const denied = searchParams.get("denied") === "1";
  const redirectTo = searchParams.get("redirect") ?? "/admin";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState<{ kind: "error" | "success"; text: string } | null>(
    denied ? { kind: "error", text: "حساب شما دسترسی مدیریتی ندارد. با حساب مالک یا مدیر فروشگاه وارد شوید." } : null,
  );
  const [isSubmitting, setIsSubmitting] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSubmitting(true);
    setMessage(null);
    const result = await requestLogin(email, password);
    if (!result.success) {
      setMessage({ kind: "error", text: result.message });
      setIsSubmitting(false);
      return;
    }
    try {
      const session = await getAdminSession();
      if (session.role !== "owner" && session.role !== "manager") {
        setMessage({ kind: "error", text: "حساب شما دسترسی مدیریتی ندارد." });
        setIsSubmitting(false);
        return;
      }
      router.replace(redirectTo.startsWith("/admin") ? redirectTo : "/admin");
      router.refresh();
    } catch {
      setMessage({ kind: "error", text: "حساب شما دسترسی مدیریتی ندارد." });
      setIsSubmitting(false);
    }
  };

  return (
    <main className="admin-login-page">
      <div className="admin-login-card">
        <div className="admin-login-brand">
          <span className="wordmark-mark">O</span>
          <div>
            <strong>ONYX SHOP</strong>
            <small>پنل مدیریت فروشگاه</small>
          </div>
        </div>
        <h1>ورود مدیران</h1>
        <p className="admin-login-hint">این بخش ویژهٔ مالک و مدیران فروشگاه است. برای خرید، از فروشگاه استفاده کنید.</p>
        {denied && (
          <p className="admin-login-denied" role="alert">
            <ShieldWarning size={15} aria-hidden="true" /> دسترسی شما به پنل مدیریت مجاز نیست.
          </p>
        )}
        <form className="admin-form" onSubmit={submit} noValidate>
          <Field
            label="ایمیل"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            error={undefined}
            autoComplete="email"
            dir="ltr"
          />
          <PasswordField
            label="رمز عبور"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="current-password"
          />
          {message && (
            <p className={message.kind === "error" ? "form-error" : "form-message"} role={message.kind === "error" ? "alert" : "status"}>
              {message.text}
            </p>
          )}
          <button className="admin-primary-button" type="submit" disabled={isSubmitting}>
            {isSubmitting ? "در حال بررسی…" : <>ورود به پنل <ArrowUpRight size={15} aria-hidden="true" /></>}
          </button>
        </form>
        <Link className="admin-store-link-inline" href="/">
          بازگشت به فروشگاه
        </Link>
      </div>
    </main>
  );
}

export default function AdminLoginForm() {
  return (
    <Suspense fallback={<main className="admin-login-page"><p className="form-message" role="status">در حال بارگذاری…</p></main>}>
      <AdminLoginFormInner />
    </Suspense>
  );
}
