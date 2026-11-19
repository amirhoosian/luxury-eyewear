"use client";

import { useState, type FormEvent } from "react";
import { ArrowUpRight } from "@phosphor-icons/react";

export type ContactFormValues = {
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
};

export type ContactSubmitResult = { ok: boolean; message: string };
export type ContactSubmitHandler = (values: ContactFormValues) => ContactSubmitResult | Promise<ContactSubmitResult>;

const initialValues: ContactFormValues = { name: "", email: "", phone: "", subject: "", message: "" };

async function sendToInbox(values: ContactFormValues): Promise<ContactSubmitResult> {
  try {
    const response = await fetch("/api/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    });
    const payload = (await response.json().catch(() => null)) as { message?: string } | null;
    if (response.ok) {
      return { ok: true, message: "پیام شما با موفقیت ارسال شد. به‌زودی پاسخ می‌دهیم." };
    }
    return { ok: false, message: payload?.message ?? "ارسال پیام ناموفق بود." };
  } catch {
    return { ok: false, message: "ارسال پیام ناموفق بود. لطفاً دوباره تلاش کنید." };
  }
}

export default function ContactForm({ onSubmit }: { onSubmit?: ContactSubmitHandler }) {
  const [values, setValues] = useState<ContactFormValues>(initialValues);
  const [error, setError] = useState("");
  const [result, setResult] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const update = (field: keyof ContactFormValues, value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
    setError("");
    setResult("");
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!values.name.trim() || !values.email.trim() || !values.subject.trim() || !values.message.trim()) {
      setError("لطفاً همه فیلدهای ضروری را تکمیل کنید.");
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(values.email)) {
      setError("لطفاً یک ایمیل معتبر وارد کنید.");
      return;
    }

    setIsSubmitting(true);
    try {
      const response = onSubmit ? await onSubmit(values) : await sendToInbox(values);
      if (response.ok) {
        setResult(response.message);
        setValues(initialValues);
      } else {
        setError(response.message);
      }
    } catch {
      setError("در آماده‌سازی پیام مشکلی پیش آمد. دوباره تلاش کنید.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form className="contact-form" noValidate onSubmit={handleSubmit} aria-busy={isSubmitting}>
      <div className="contact-form-grid">
        <label><span className="field-label">نام و نام خانوادگی</span><input required value={values.name} onChange={(event) => update("name", event.target.value)} /></label>
        <label><span className="field-label">ایمیل</span><input required type="email" value={values.email} onChange={(event) => update("email", event.target.value)} /></label>
        <label><span className="field-label">تلفن <span className="field-optional">(اختیاری)</span></span><input type="tel" value={values.phone} onChange={(event) => update("phone", event.target.value)} /></label>
        <label><span className="field-label">موضوع</span><input required value={values.subject} onChange={(event) => update("subject", event.target.value)} /></label>
      </div>
      <label><span className="field-label">پیام</span><textarea required rows={5} value={values.message} onChange={(event) => update("message", event.target.value)} /></label>
      {error && <p className="form-error" role="alert">{error}</p>}
      {result && <p className="form-message" role="status">{result}</p>}
      <button className="button button-light contact-submit" type="submit" disabled={isSubmitting}>{isSubmitting ? "در حال آماده‌سازی…" : "ارسال پیام"}<ArrowUpRight size={18} weight="regular" aria-hidden="true" /></button>
    </form>
  );
}
