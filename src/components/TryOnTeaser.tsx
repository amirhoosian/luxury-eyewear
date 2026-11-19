"use client";

import { FormEvent, useState } from "react";
import { ArrowUpRight, Sparkle } from "@phosphor-icons/react";

export default function TryOnTeaser() {
  const [email, setEmail] = useState("");
  const [emailMessage, setEmailMessage] = useState("");

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!email.trim() || !email.includes("@")) {
      setEmailMessage("لطفاً یک ایمیل معتبر وارد کنید.");
      return;
    }
    setEmailMessage("ایمیل شما ثبت نشد؛ این فرم در حال حاضر فقط نمایشی است.");
  };

  return (
    <section className="try-on-section shell" id="try-on">
      <div className="try-on-content"><span className="eyebrow">در حال توسعه / ۱۴۰۳</span><h2>قبل از انتخاب، <em>خودتان را ببینید.</em></h2><p>تجربه تست مجازی ONYX SHOP به‌زودی آماده می‌شود. برای باخبر شدن از زمان عرضه، ایمیل خود را ثبت کنید.</p><form noValidate onSubmit={handleSubmit}><label className="sr-only" htmlFor="try-on-email">ایمیل</label><input id="try-on-email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="ایمیل شما" /><button type="submit" aria-label="ثبت ایمیل"><ArrowUpRight size={18} weight="regular" aria-hidden="true" /></button></form>{emailMessage && <p className="form-message" role="status">{emailMessage}</p>}</div><div className="try-on-mark">O<Sparkle size={38} weight="thin" aria-hidden="true" /></div>
    </section>
  );
}
