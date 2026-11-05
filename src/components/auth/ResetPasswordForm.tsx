"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { FormEvent, useState } from "react";
import AuthShell from "@/components/auth/AuthShell";
import PasswordField from "@/components/auth/PasswordField";
import { requestNewPassword } from "@/services/auth";
import { ArrowUpRight } from "@phosphor-icons/react";

export default function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState<{ kind: "error" | "success"; text: string } | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSubmitting(true);
    setMessage(null);
    setFieldErrors({});
    const result = await requestNewPassword(password, confirmPassword, token);
    setIsSubmitting(false);
    setFieldErrors(result.fieldErrors ?? {});
    setMessage({ kind: result.success ? "success" : "error", text: result.message });
  };

  return (
    <AuthShell
      title="تعیین رمز عبور جدید"
      subtitle="رمز تازه‌ای برای حساب خود انتخاب کنید."
      footer={<span>نیازی به ورود ندارید؟ <Link href="/">بازگشت به خانه</Link></span>}
    >
      <form onSubmit={submit} noValidate className="auth-form">
        <PasswordField label="رمز عبور جدید" value={password} onChange={(event) => setPassword(event.target.value)} error={fieldErrors.password} autoComplete="new-password" hint="دست‌کم ۱۲ نویسه شامل حرف و عدد" />
        <PasswordField label="تکرار رمز عبور جدید" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} error={fieldErrors.confirmPassword} autoComplete="new-password" />
        {!token && <p className="form-error" role="alert">پیوند بازیابی معتبر نیست. دوباره درخواست بازیابی بدهید.</p>}
        {message && <p className={message.kind === "error" ? "form-error" : "form-message"} role={message.kind === "error" ? "alert" : "status"}>{message.text}</p>}
        {message?.kind === "success" && (
          <Link className="text-link" href="/login">ورود با رمز جدید <ArrowUpRight size={15} weight="regular" aria-hidden="true" /></Link>
        )}
        <button className="button button-light auth-submit" type="submit" disabled={isSubmitting || !token}>
          {isSubmitting ? "در حال ذخیره…" : "ذخیره رمز جدید"}
        </button>
      </form>
    </AuthShell>
  );
}
