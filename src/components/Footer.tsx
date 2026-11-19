import Link from "next/link";
import Image from "next/image";
import ContactSupportCard from "@/components/support/ContactSupportCard";
import { storeInformation } from "@/data/store";
import { brand } from "@/lib/brand";

export default function Footer() {
  return (
    <footer className="site-footer" id="story">
      <section className="contact-section shell" id="contact">
        <div className="contact-heading"><span className="eyebrow">در تماس بمانید</span><h2>با ONYX SHOP <em>صحبت کنید</em></h2><p>برای انتخاب فریم، همکاری یا پرسش درباره سفارش، پیام خود را برای ما بنویسید.</p></div>
        <ContactSupportCard />
      </section>
      <section className="shell footer-grid" aria-label="اطلاعات فروشگاه">
        <div className="footer-column">
          <span className="eyebrow">اطلاعات فروشگاه</span>
          <span>آدرس فروشگاه: {storeInformation.address}</span>
          <span>صاحب فروشگاه: {storeInformation.owner}</span>
          <a href={`tel:${storeInformation.phone}`}>شماره تماس: {storeInformation.phone}</a>
          <a href={`mailto:${brand.email}`}>{brand.email}</a>
          <span>شنبه تا پنجشنبه، ۱۰ تا ۱۹</span>
        </div>
        <div>
          <Link className="wordmark footer-wordmark" href="/" aria-label="ONYX SHOP، صفحه اصلی">
            <Image className="footer-logo footer-logo-dark" src="/onyx-logo.svg" alt="" aria-hidden="true" width={180} height={45} />
            <Image className="footer-logo footer-logo-light" src="/onyx-logo-light.svg" alt="" aria-hidden="true" width={180} height={45} />
          </Link>
          <p className="footer-note">فرم‌هایی برای نگاه کردن، ماندن و به یاد آوردن.</p>
        </div>
        <div className="footer-column">
          <span className="eyebrow">دسترسی سریع</span>
          <Link href="/products">فروشگاه</Link>
          <Link href="/#collection">کلکسیون</Link>
          <Link href="/#categories">دسته‌بندی‌ها</Link>
          <Link href="/favorites">علاقه‌مندی‌ها</Link>
          <Link href="/try-on">تست مجازی</Link>
        </div>
      </section>
      <div className="shell footer-bottom" style={{ flexDirection: "column", alignItems: "flex-start", gap: "8px" }}>
        <span>تمامی حقوق این فروشگاه محفوظ است.</span>
        <span>طراحی و توسعه توسط امیرحسین روحیان</span>
      </div>
    </footer>
  );
}
