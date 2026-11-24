"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowDown, ArrowUpRight } from "@phosphor-icons/react";

/**
 * Editorial eyewear hero.
 *
 * A warm, asymmetric composition: a framed campaign photograph, a small
 * product inset, and a restrained copy column. The hero is a normal
 * document-flow section (not a fixed/sticky overlay), so it can never intrude
 * into the sticky navbar.
 */
export default function HeroEditorial() {
  return (
    <section className="hero-editorial" aria-label="کلکسیون عینک آفتابی">
      <div className="hero-editorial-shell shell">
        <div className="hero-editorial-copy">
          <span className="eyebrow">کلکسیون ۱۴۰۴</span>
          <h1>
            نگاه شما،
            <br />
            <em>متمایز</em>
          </h1>
          <p>
            فریم‌های سبک، عدسی‌های دقیق و جزئیاتی که در نگاه اول دیده می‌شوند.
            کلکسیونی برای کسانی که فرم را پیش از هر چیز انتخاب می‌کنند.
          </p>

          <div className="hero-editorial-actions">
            <Link className="button button-light" href="#collection">
              مشاهده کلکسیون
              <ArrowDown size={18} weight="regular" aria-hidden="true" />
            </Link>
            <Link className="text-link" href="/#try-on">
              تست مجازی — به‌زودی
              <ArrowUpRight size={15} weight="regular" aria-hidden="true" />
            </Link>
          </div>

          <div className="hero-editorial-notes" aria-label="ویژگی‌های کلکسیون">
            <span>طراحی متمایز</span>
            <span>جزئیات دقیق</span>
            <span>فرم‌های سبک</span>
          </div>
        </div>

        <div className="hero-editorial-visual">
          <div className="hero-editorial-photo-frame">
            <Image
              className="hero-editorial-photo"
              src="/images/hero/onyx-campaign-hero.jpg"
              alt="مدل با عینک آفتابی در نور طبیعی"
              fill
              priority
              sizes="(max-width: 760px) 92vw, 55vw"
            />
            <span className="hero-editorial-photo-shade" aria-hidden="true" />
          </div>

          <div className="hero-editorial-product-card">
            <Image
              src="/images/hero/aviator-gold.webp"
              alt="عینک آفتابی خلبانی با فریم طلایی"
              width={360}
              height={223}
              sizes="(max-width: 760px) 30vw, 14vw"
            />
            <span>AVIATOR / GOLD</span>
          </div>

          <div className="hero-editorial-caption" aria-hidden="true">
            <span>EYEWEAR / ۱۴۰۴</span>
            <span>۰۱ — ۰۶</span>
          </div>
        </div>
      </div>

      <div className="hero-editorial-foot shell">
        <span>استودیو فریم / ۱۴۰۴</span>
        <span>برای دیدن کلکسیون اسکرول کنید</span>
      </div>
    </section>
  );
}