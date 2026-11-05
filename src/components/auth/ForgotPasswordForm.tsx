"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import AuthShell from "@/components/auth/AuthShell";
import Field from "@/components/auth/Field";
import { requestPasswordReset } from "@/services/auth";
import { ArrowUpRight } from "@phosphor-icons/react";

export default function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState<{ kind: "error" | "success"; text: string } | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSubmitting(true);
    setMessage(null);
    setFieldErrors({});
    const result = await requestPasswordReset(email);
    setIsSubmitting(false);
    setFieldErrors(result.fieldErrors ?? {});
    setMessage({ kind: result.success ? "success" : "error", text: result.message });
  };

  return (
    <AuthShell
      title="بازیابی رمز عبور"
      subtitle="ایمیل حساب خود را وارد کنید تا پیام بازیابی برایتان ثبت شود."
      footer={<span>رمز را به یاد آوردید؟ <Link href="/login">وارد شوید</Link></span>}
    >
      <form onSubmit={submit} noValidate className="auth-form">
        <Field label="ایمیل" type="email" value={email} onChange={(event) => setEmail(event.target.value)} error={fieldErrors.email} autoComplete="email" dir="ltr" />
        {message && <p className={message.kind === "error" ? "form-error" : "form-message"} role={message.kind === "error" ? "alert" : "status"}>{message.text}</p>}
        {message?.kind === "success" && (
          <Link className="text-link" href="/reset-password">رفتن به صفحه تعیین رمز جدید (نمایشی) <ArrowUpRight size={15} weight="regular" aria-hidden="true" /></Link>
        )}
        <button className="button button-light auth-submit" type="submit" disabled={isSubmitting}>
          {isSubmitting ? "در حال ارسال…" : "ارسال پیام بازیابی"}
        </button>
      </form>
    </AuthShell>
  );
}
