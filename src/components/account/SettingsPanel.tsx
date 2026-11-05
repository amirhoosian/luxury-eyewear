"use client";

import { FormEvent, useState } from "react";
import PasswordField from "@/components/auth/PasswordField";
import { useSession } from "@/context/SessionContext";
import { requestPasswordChange } from "@/services/auth";

export default function SettingsPanel() {
  const { signOut } = useSession();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState<{ kind: "error" | "success"; text: string } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage(null);
    if (password !== confirmPassword) {
      setMessage({ kind: "error", text: "تکرار رمز عبور با رمز عبور یکسان نیست." });
      return;
    }
    setIsSubmitting(true);
    const result = await requestPasswordChange(password);
    setIsSubmitting(false);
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
        <PasswordField label="رمز عبور جدید" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="new-password" hint="دست‌کم ۱۲ نویسه شامل حرف و عدد" />
        <PasswordField label="تکرار رمز عبور جدید" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} autoComplete="new-password" />
        {message && <p className={message.kind === "error" ? "form-error" : "form-message"} role={message.kind === "error" ? "alert" : "status"}>{message.text}</p>}
        <button className="button button-light" type="submit" disabled={isSubmitting}>{isSubmitting ? "در حال ذخیره…" : "ذخیره رمز جدید"}</button>
      </form>
      <div className="account-danger">
        <h3>خروج از حساب</h3>
        <p>نشست شما روی این دستگاه پایان می‌یابد.</p>
        <button className="text-link" type="button" onClick={() => void signOut()}>خروج از حساب کاربری</button>
      </div>
    </section>
  );
}
