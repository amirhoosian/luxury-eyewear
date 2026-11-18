"use client";

import Hero3D from "@/components/hero/Hero3D";
import { ArrowUpRight } from "@phosphor-icons/react";

export default function Hero() {
  return (
    <section className="hero shell" aria-label="معرفی مجموعه ONYX SHOP">
      <div className="hero-copy">
        <span className="hero-kicker">ONYX SHOP / عینک‌های لوکس</span>
        <h1>
          ساخته‌شده برای <em>نگاه‌های متمایز</em>
        </h1>
        <p>فریم‌های منتخب آفتابی، طبی و محدود؛ روایتی از فرم، نور و جزئیات.</p>
        <div className="hero-actions">
          <a className="button button-light" href="#collection">
            مشاهده کلکسیون <ArrowUpRight size={18} weight="regular" aria-hidden="true" />
          </a>
          <a className="text-link" href="#contact">
            تماس با ما <ArrowUpRight size={16} weight="regular" aria-hidden="true" />
          </a>
          <a className="text-link" href="#try-on">
            تست مجازی هوشمند <ArrowUpRight size={16} weight="regular" aria-hidden="true" />
          </a>
        </div>
      </div>
      <Hero3D />
      <div className="hero-caption">
        <span>استودیو فریم / ۱۴۰۳</span>
        <span>تجربه سه‌بعدی</span>
      </div>
    </section>
  );
}
