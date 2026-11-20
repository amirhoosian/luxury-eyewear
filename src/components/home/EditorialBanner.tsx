import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "@phosphor-icons/react/ssr";

/** Wide editorial campaign banner (reference's "THE ART OF VISION" block). */
export default function EditorialBanner() {
  return (
    <section className="editorial-banner shell" aria-label="کمپین جدید ONYX">
      <div className="editorial-banner-media">
        <Image
          src="/images/hero/aviator-gold.webp"
          alt="عینک آفتابی خلبانی با فریم طلایی"
          fill
          sizes="(max-width: 850px) 100vw, 50vw"
        />
      </div>
      <div className="editorial-banner-copy">
        <span className="eyebrow">New Collection / ۱۴۰۴</span>
        <h2>
          THE ART OF <em>VISION</em>
        </h2>
        <p>
          روایتی از فرم، نور و جزئیات؛ کلکسیون جدید عینک‌های آفتابی ONYX برای نگاه‌هایی
          که می‌خواهند دیده شوند.
        </p>
        <Link className="button button-gold" href="/explore">
          مشاهده کالکشن
          <ArrowUpRight size={18} weight="regular" aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}