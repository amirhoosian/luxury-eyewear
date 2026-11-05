"use client";

import { useEffect, useState } from "react";
import Field from "@/components/auth/Field";

type Profile = { first_name: string; last_name: string; phone: string | null };

export default function ProfilePanel() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phone, setPhone] = useState("");
  const [feedback, setFeedback] = useState<{ kind: "error" | "success"; text: string } | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      // ایجاد پروفایل در اولین ورود و سپس خواندن آن
      await fetch("/api/commerce/profile", { method: "POST" }).catch(() => undefined);
      const response = await fetch("/api/commerce/profile", { cache: "no-store" }).catch(() => null);
      if (cancelled) return;
      if (response?.ok) {
        const payload = await response.json().catch(() => null);
        const data = payload?.data as Profile | undefined;
        if (data) {
          setProfile(data);
          setFirstName(data.first_name ?? "");
          setLastName(data.last_name ?? "");
          setPhone(data.phone ?? "");
        }
      } else {
        setFeedback({ kind: "error", text: "خواندن پروفایل ممکن نشد. صفحه را دوباره بارگذاری کنید." });
      }
      setIsLoading(false);
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  const save = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSaving(true);
    setFeedback(null);
    const response = await fetch("/api/commerce/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ first_name: firstName.trim(), last_name: lastName.trim(), phone: phone.trim() }),
    }).catch(() => null);
    setIsSaving(false);
    if (response?.ok) {
      setFeedback({ kind: "success", text: "پروفایل به‌روزرسانی شد." });
      return;
    }
    const payload = await response?.json().catch(() => null);
    setFeedback({ kind: "error", text: payload?.message ?? "ذخیره پروفایل ممکن نشد." });
  };

  if (isLoading) return <p className="form-message" role="status">در حال خواندن پروفایل…</p>;

  return (
    <section className="account-panel" aria-label="پروفایل">
      <h2>پروفایل</h2>
      <form className="account-form" onSubmit={save} noValidate>
        <div className="field-grid">
          <Field label="نام" value={firstName} onChange={(event) => setFirstName(event.target.value)} autoComplete="given-name" />
          <Field label="نام خانوادگی" value={lastName} onChange={(event) => setLastName(event.target.value)} autoComplete="family-name" />
        </div>
        <Field label="شماره موبایل" value={phone} onChange={(event) => setPhone(event.target.value)} inputMode="tel" autoComplete="tel" dir="ltr" placeholder="۰۹۱۲۳۴۵۶۷۸۹" />
        {feedback && <p className={feedback.kind === "error" ? "form-error" : "form-message"} role={feedback.kind === "error" ? "alert" : "status"}>{feedback.text}</p>}
        <button className="button button-light" type="submit" disabled={isSaving}>{isSaving ? "در حال ذخیره…" : "ذخیره تغییرات"}</button>
      </form>
      {profile === null && <p className="demo-note">پروفایل شما در اولین ذخیره‌سازی ساخته می‌شود.</p>}
    </section>
  );
}
