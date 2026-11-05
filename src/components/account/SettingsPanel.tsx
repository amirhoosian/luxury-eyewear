"use client";

import { FormEvent, useState } from "react";
import PasswordField from "@/components/auth/PasswordField";
import { useDemoAuth } from "@/context/DemoAuthContext";
import { requestNewPassword } from "@/services/auth";

export default function SettingsPanel() {
  const { signOutDemo } = useDemoAuth();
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
    const result = await requestNewPassword(password, confirmPassword);
    setIsSubmitting(false);
    setFieldErrors(result.fieldErrors ?? {});
    setMessage({ kind: result.success ? "success" : "error", text: result.message });
    if (result.success) {
      setPassword("");
      setConfirmPassword("");
    }
  };

  return (
    <section className="account-panel" aria-label="تنظیمات">
      <h2>تنظیمات</h2>
      <form className="account-form" onSubmit={submit} noValidate>
        <h3>تغییر رمز عبور</h3>
        <PasswordField label="رمز عبور جدید" value={password} onChange={(event) => setPassword(event.target.value)} error={fieldErrors.password} autoComplete="new-password" hint="دست‌کم ۸ نویسه شامل حرف و عدد" />
        <PasswordField label="تکرار رمز عبور جدید" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} error={fieldErrors.confirmPassword} autoComplete="new-password" />
        {message && <p className={message.kind === "error" ? "form-error" : "form-message"} role={message.kind === "error" ? "alert" : "status"}>{message.text}</p>}
        <button className="button button-light" type="submit" disabled={isSubmitting}>{isSubmitting ? "در حال ذخیره…" : "ذخیره رمز جدید"}</button>
      </form>
      <div className="account-danger">
        <h3>خروج از حساب</h3>
        <p>نشست نمایشی شما روی همین دستگاه پایان می‌یابد.</p>
        <button className="text-link" type="button" onClick={signOutDemo}>خروج از حساب کاربری</button>
      </div>
    </section>
  );
}
