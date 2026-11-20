"use client";

import Link from "next/link";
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
      <div className="try-on-content">
        <span className="eyebrow">تجربه مجازی عینک</span>
        <h2>
          تست مجازی <em>عینک</em>
        </h2>
        <p>
          فریم مورد علاقه‌تان را روی صورت خود ببینید؛ پیش‌نمایش زنده با فناوری تشخیص
          چهره، پیش از خرید.
        </p>
        <Link className="button button-gold try-on-cta" href="/try-on">
          شروع تست مجازی
          <ArrowUpRight size={18} weight="regular" aria-hidden="true" />
        </Link>

        <form noValidate onSubmit={handleSubmit}>
          <label className="sr-only" htmlFor="try-on-email">
            ایمیل
          </label>
          <input
            id="try-on-email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="برای اطلاع از زمان عرضه، ایمیل خود را وارد کنید"
          />
          <button type="submit" aria-label="ثبت ایمیل">
            <ArrowUpRight size={18} weight="regular" aria-hidden="true" />
          </button>
        </form>
        {emailMessage && (
          <p className="form-message" role="status">
            {emailMessage}
          </p>
        )}
      </div>

      <div className="try-on-visual" aria-hidden="true">
        <div className="try-on-scan">
          <span className="try-on-scan-frame try-on-scan-frame--left" />
          <span className="try-on-scan-frame try-on-scan-frame--right" />
          <span className="try-on-scan-bridge" />
          <span className="try-on-scan-dot try-on-scan-dot--a" />
          <span className="try-on-scan-dot try-on-scan-dot--b" />
          <span className="try-on-scan-dot try-on-scan-dot--c" />
          <span className="try-on-scan-line" />
          <Sparkle className="try-on-scan-sparkle" size={28} weight="thin" />
        </div>
      </div>
    </section>
  );
}