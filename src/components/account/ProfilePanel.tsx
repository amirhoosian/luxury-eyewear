"use client";

import { FormEvent, useState } from "react";
import { useDemoAuth } from "@/context/DemoAuthContext";
import { validateEmail } from "@/services/auth";
import Field from "@/components/auth/Field";

export default function ProfilePanel() {
  const { user, signInDemo } = useDemoAuth();
  const [name, setName] = useState(user?.name ?? "");
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [feedback, setFeedback] = useState<{ kind: "error" | "success"; text: string } | null>(null);

  if (!user) return null;

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!name.trim()) {
      setFeedback({ kind: "error", text: "نام و نام خانوادگی را وارد کنید." });
      return;
    }
    if (phone && !/^09\d{9}$/.test(phone.replace(/\s/g, ""))) {
      setFeedback({ kind: "error", text: "شماره موبایل باید ۱۱ رقم و با ۰۹ شروع شود." });
      return;
    }
    const emailError = validateEmail(user.email);
    if (emailError) {
      setFeedback({ kind: "error", text: emailError });
      return;
    }
    signInDemo({ ...user, name: name.trim(), phone: phone.replace(/\s/g, "") });
    setFeedback({ kind: "success", text: "پروفایل نمایشی به‌روزرسانی شد." });
  };

  return (
    <section className="account-panel" aria-label="پروفایل">
      <h2>پروفایل</h2>
      <form className="account-form" onSubmit={submit} noValidate>
        <Field label="نام و نام خانوادگی" value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" />
        <Field label="ایمیل" value={user.email} readOnly hint="ایمیل در نسخه نمایشی قابل تغییر نیست." dir="ltr" />
        <Field label="شماره موبایل" value={phone} onChange={(event) => setPhone(event.target.value)} inputMode="tel" autoComplete="tel" dir="ltr" placeholder="۰۹۱۲۳۴۵۶۷۸۹" />
        {feedback && <p className={feedback.kind === "error" ? "form-error" : "form-message"} role={feedback.kind === "error" ? "alert" : "status"}>{feedback.text}</p>}
        <button className="button button-light" type="submit">ذخیره تغییرات</button>
      </form>
    </section>
  );
}
