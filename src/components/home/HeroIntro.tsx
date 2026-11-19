"use client";

import { ArrowUpRight } from "@phosphor-icons/react";

/**
 * Editorial bridge between the new campaign hero and the catalogue.
 * This preserves the headline, description and navigation actions from the
 * previous 3D hero without carrying its WebGL presentation forward.
 */
export default function HeroIntro() {
  return (
    <section className="hero-intro shell" aria-labelledby="hero-intro-title">
      <div className="hero-intro-copy">
        <span className="eyebrow">ONYX SHOP / عینک‌های لوکس</span>
        <span className="hero-intro-note">استودیو فریم / ۱۴۰۳</span>
        <h2 id="hero-intro-title">
          ساخته‌شده برای <em>نگاه‌های متمایز</em>
        </h2>
        <p>فریم‌های منتخب آفتابی، طبی و محدود؛ روایتی از فرم، نور و جزئیات.</p>
        <div className="hero-intro-actions">
          <a className="button button-light" href="#collection">
            مشاهده کالکشن
            <ArrowUpRight size={18} weight="regular" aria-hidden="true" />
          </a>
          <a className="text-link" href="#contact">
            تماس با ما
            <ArrowUpRight size={16} weight="regular" aria-hidden="true" />
          </a>
          <a className="text-link" href="#try-on">
            تست مجازی هوشمند
            <ArrowUpRight size={16} weight="regular" aria-hidden="true" />
          </a>
        </div>
      </div>

      <div className="hero-intro-aside">
        <nav className="hero-intro-index" aria-label="دسترسی سریع به بخش‌های فروشگاه">
          <a href="#collection">
            <span className="hero-intro-number">۰۱</span>
            <span className="hero-intro-item-copy">
              <strong>کلکسیون</strong>
              <span>فریم‌های منتخب آفتابی و طبی</span>
            </span>
            <span className="hero-intro-item-end">
              <span className="hero-intro-item-tag">Collection</span>
              <ArrowUpRight size={18} weight="regular" aria-hidden="true" />
            </span>
          </a>
          <a href="#try-on">
            <span className="hero-intro-number">۰۲</span>
            <span className="hero-intro-item-copy">
              <strong>تست مجازی</strong>
              <span>امتحان فریم روی صورت</span>
            </span>
            <span className="hero-intro-item-end">
              <span className="hero-intro-item-tag">Virtual try-on</span>
              <ArrowUpRight size={18} weight="regular" aria-hidden="true" />
            </span>
          </a>
          <a href="#contact">
            <span className="hero-intro-number">۰۳</span>
            <span className="hero-intro-item-copy">
              <strong>مشاوره</strong>
              <span>تماس با استودیو ONYX</span>
            </span>
            <span className="hero-intro-item-end">
              <span className="hero-intro-item-tag">Studio</span>
              <ArrowUpRight size={18} weight="regular" aria-hidden="true" />
            </span>
          </a>
        </nav>
      </div>
    </section>
  );
}