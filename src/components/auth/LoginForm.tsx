"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import AuthShell from "@/components/auth/AuthShell";
import Field from "@/components/auth/Field";
import PasswordField from "@/components/auth/PasswordField";
import { useDemoAuth } from "@/context/DemoAuthContext";
import { requestLogin } from "@/services/auth";
import { ArrowUpRight } from "@phosphor-icons/react";

export default function LoginForm() {
  const router = useRouter();
  const { signInDemo, user } = useDemoAuth();
  const [email, setEmail] = useState(user?.email ?? "");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState<{ kind: "error" | "success"; text: string } | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSubmitting(true);
    setMessage(null);
    setFieldErrors({});
    const result = await requestLogin(email, password);
    setIsSubmitting(false);
    if (result.success && result.user) {
      signInDemo(result.user);
      setMessage({ kind: "success", text: result.message });
      router.push("/account");
      return;
    }
    setFieldErrors(result.fieldErrors ?? {});
    setMessage({ kind: "error", text: result.message });
  };

  return (
    <AuthShell
      title="ورود به ناوا"
      subtitle="برای پیگیری سفارش‌ها و علاقه‌مندی‌ها وارد حساب خود شوید."
      footer={
        <>
          <span>حساب ندارید؟ <Link href="/register">ثبت‌نام کنید</Link></span>
          <Link href="/forgot-password">رمز عبور را فراموش کرده‌اید؟</Link>
        </>
      }
    >
      <form onSubmit={submit} noValidate className="auth-form">
        <Field label="ایمیل" type="email" value={email} onChange={(event) => setEmail(event.target.value)} error={fieldErrors.email} autoComplete="email" dir="ltr" />
        <PasswordField label="رمز عبور" value={password} onChange={(event) => setPassword(event.target.value)} error={fieldErrors.password} autoComplete="current-password" />
        {message && <p className={message.kind === "error" ? "form-error" : "form-message"} role={message.kind === "error" ? "alert" : "status"}>{message.text}</p>}
        <button className="button button-light auth-submit" type="submit" disabled={isSubmitting}>
          {isSubmitting ? "در حال بررسی…" : <>ورود <ArrowUpRight size={17} weight="regular" aria-hidden="true" /></>}
        </button>
      </form>
    </AuthShell>
  );
}
