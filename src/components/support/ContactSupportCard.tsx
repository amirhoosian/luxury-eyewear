"use client";

import { ArrowUpRight, Headset } from "@phosphor-icons/react";

/**
 * Compact replacement for the old contact form. It introduces the live support
 * chat and opens the floating widget; the full contact details stay in the
 * footer columns.
 */
export default function ContactSupportCard() {
  return (
    <div className="contact-support-card">
      <span className="contact-support-card-icon" aria-hidden="true">
        <Headset size={26} weight="regular" />
      </span>
      <div className="contact-support-card-copy">
        <h3>پشتیبانی زنده ONYX</h3>
        <p>
          برای مشاوره خرید، پیگیری سفارش یا خدمات پس از فروش، همین حالا با کارشناسان ما
          گفتگو کنید. پاسخ‌ها در همین گفتگو برای شما ذخیره می‌شوند.
        </p>
      </div>
      <button
        type="button"
        className="button button-light contact-support-card-button"
        onClick={() => window.dispatchEvent(new Event("onyx:open-support"))}
      >
        شروع گفتگو
        <ArrowUpRight size={18} weight="regular" aria-hidden="true" />
      </button>
      <span className="contact-support-card-note">پاسخگویی در ساعات کاری فروشگاه</span>
    </div>
  );
}