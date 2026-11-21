import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "@phosphor-icons/react/ssr";

/** Two-card editorial campaign block (reference's paired campaign cards). */
export default function EditorialBanner() {
  return (
    <section className="campaign-grid shell" aria-label="کمپین‌های ONYX">
      <article className="campaign-card">
        <Image
          src="/images/hero/aviator-gold.webp"
          alt="عینک آفتابی خلبانی با فریم طلایی"
          fill
          sizes="(max-width: 850px) 100vw, 50vw"
        />
        <div className="campaign-card-overlay" aria-hidden="true" />
        <div className="campaign-card-copy">
          <span className="eyebrow">New Collection / ۱۴۰۴</span>
          <h2>
            THE ART OF <em>VISION</em>
          </h2>
          <Link className="campaign-card-cta" href="/explore">
            مشاهده کالکشن
            <ArrowUpRight size={16} weight="regular" aria-hidden="true" />
          </Link>
        </div>
      </article>

      <article className="campaign-card">
        <Image
          src="/images/hero/wayfarer-noir.webp"
          alt="عینک آفتابی ویفرر با فریم مشکی"
          fill
          sizes="(max-width: 850px) 100vw, 50vw"
        />
        <div className="campaign-card-overlay" aria-hidden="true" />
        <div className="campaign-card-copy">
          <span className="eyebrow">ONYX SHOP / نسخه محدود</span>
          <h2>
            FOR MODERN <em>MINDS</em>
          </h2>
          <Link className="campaign-card-cta" href="/explore">
            کشف کلکسیون
            <ArrowUpRight size={16} weight="regular" aria-hidden="true" />
          </Link>
        </div>
      </article>
    </section>
  );
}