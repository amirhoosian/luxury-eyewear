import Link from "next/link";
import Image from "next/image";
import ContactSupportCard from "@/components/support/ContactSupportCard";
import { storeInformation } from "@/data/store";
import { brand } from "@/lib/brand";

export default function Footer() {
  return (
    <footer className="site-footer" id="story">
      <section className="contact-section shell" id="contact">
        <div className="contact-heading">
          <span className="eyebrow">در تماس بمانید</span>
          <h2>
            با ONYX SHOP <em>صحبت کنید</em>
          </h2>
          <p>برای انتخاب فریم، همکاری یا پرسش درباره سفارش، پیام خود را برای ما بنویسید.</p>
        </div>
        <ContactSupportCard />
      </section>

      <section className="shell footer-grid footer-grid--lux" aria-label="اطلاعات فروشگاه">
        <div className="footer-column footer-brand">
          <Link className="wordmark footer-wordmark" href="/" aria-label="ONYX SHOP، صفحه اصلی">
            <Image className="footer-logo footer-logo-dark" src="/onyx-logo.svg" alt="" aria-hidden="true" width={180} height={45} />
            <Image className="footer-logo footer-logo-light" src="/onyx-logo-light.svg" alt="" aria-hidden="true" width={180} height={45} />
          </Link>
          <p className="footer-tagline">Vision Beyond Limits</p>
          <p className="footer-note">فرم‌هایی برای نگاه کردن، ماندن و به یاد آوردن.</p>
        </div>

        <div className="footer-column">
          <span className="eyebrow">فروشگاه</span>
          <Link href="/products">همه عینک‌های آفتابی</Link>
          <Link href="/explore">کشف کلکسیون</Link>
          <Link href="/#collection">کلکسیون جدید</Link>
          <Link href="/try-on">تست مجازی</Link>
        </div>

        <div className="footer-column">
          <span className="eyebrow">خدمات مشتریان</span>
          <Link href="/#contact">تماس با ما</Link>
          <Link href="/cart">سبد خرید</Link>
          <Link href="/account">حساب کاربری</Link>
          <Link href="/favorites">علاقه‌مندی‌ها</Link>
        </div>

        <div className="footer-column">
          <span className="eyebrow">اطلاعات تماس</span>
          <span>آدرس فروشگاه: {storeInformation.address}</span>
          <span>صاحب فروشگاه: {storeInformation.owner}</span>
          <a href={`tel:${storeInformation.phone}`}>شماره تماس: {storeInformation.phone}</a>
          <a href={`mailto:${brand.email}`}>{brand.email}</a>
          <span>شنبه تا پنجشنبه، ۱۰ تا ۱۹</span>
        </div>
      </section>

      <div className="shell footer-bottom">
        <span>تمامی حقوق این فروشگاه محفوظ است.</span>
        <span className="footer-signature">Vision Beyond Limits</span>
        <span>طراحی و توسعه توسط امیرحسین روحیان</span>
      </div>
    </footer>
  );
}