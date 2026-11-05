"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import AuthShell from "@/components/auth/AuthShell";
import Field from "@/components/auth/Field";
import PasswordField from "@/components/auth/PasswordField";
import { useDemoAuth } from "@/context/DemoAuthContext";
import { requestRegistration } from "@/services/auth";
import { ArrowUpRight } from "@phosphor-icons/react";

export default function RegisterForm() {
  const router = useRouter();
  const { signInDemo } = useDemoAuth();
  const [fields, setFields] = useState({ name: "", email: "", password: "", confirmPassword: "" });
  const [message, setMessage] = useState<{ kind: "error" | "success"; text: string } | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const update = (key: keyof typeof fields) => (event: React.ChangeEvent<HTMLInputElement>) =>
    setFields((current) => ({ ...current, [key]: event.target.value }));

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSubmitting(true);
    setMessage(null);
    setFieldErrors({});
    const result = await requestRegistration(fields.name, fields.email, fields.password, fields.confirmPassword);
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
      title="ساخت حساب ناوا"
      subtitle="با یک حساب ساده، سفارش‌ها و علاقه‌مندی‌های خود را همراه داشته باشید."
      footer={<span>قبلاً ثبت‌نام کرده‌اید؟ <Link href="/login">وارد شوید</Link></span>}
    >
      <form onSubmit={submit} noValidate className="auth-form">
        <Field label="نام و نام خانوادگی" value={fields.name} onChange={update("name")} error={fieldErrors.name} autoComplete="name" />
        <Field label="ایمیل" type="email" value={fields.email} onChange={update("email")} error={fieldErrors.email} autoComplete="email" dir="ltr" />
        <PasswordField label="رمز عبور" value={fields.password} onChange={update("password")} error={fieldErrors.password} autoComplete="new-password" hint="دست‌کم ۸ نویسه شامل حرف و عدد" />
        <PasswordField label="تکرار رمز عبور" value={fields.confirmPassword} onChange={update("confirmPassword")} error={fieldErrors.confirmPassword} autoComplete="new-password" />
        {message && <p className={message.kind === "error" ? "form-error" : "form-message"} role={message.kind === "error" ? "alert" : "status"}>{message.text}</p>}
        <button className="button button-light auth-submit" type="submit" disabled={isSubmitting}>
          {isSubmitting ? "در حال ثبت…" : <>ثبت‌نام <ArrowUpRight size={17} weight="regular" aria-hidden="true" /></>}
        </button>
      </form>
    </AuthShell>
  );
}
