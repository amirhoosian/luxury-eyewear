import Link from "next/link";
import ContactForm from "@/components/ContactForm";
import { storeInformation } from "@/data/store";

export default function Footer() {
  return (
    <footer className="site-footer" id="story">
      <div className="shell footer-grid">
        <div>
          <Link className="wordmark footer-wordmark" href="/">
            <span className="wordmark-mark">N</span>
            <span>ناوا</span>
          </Link>
          <p className="footer-note">فرم‌هایی برای نگاه کردن، ماندن و به یاد آوردن.</p>
        </div>
        <div className="footer-column">
          <span className="eyebrow">دسترسی سریع</span>
          <Link href="/#collection">کلکسیون</Link>
          <Link href="/#categories">دسته‌بندی‌ها</Link>
          <Link href="/#try-on">تست مجازی</Link>
        </div>
        <div className="footer-column">
          <span className="eyebrow">ارتباط</span>
          <span>آدرس فروشگاه: {storeInformation.address}</span>
          <span>صاحب فروشگاه: {storeInformation.owner}</span>
          <a href={`tel:${storeInformation.phone}`}>شماره تماس: {storeInformation.phone}</a>
          <a href="mailto:hello@nava-eyewear.ir">hello@nava-eyewear.ir</a>
          <span>شنبه تا پنجشنبه، ۱۰ تا ۱۹</span>
        </div>
      </div>
      <section className="contact-section shell" id="contact">
        <div className="contact-heading"><span className="eyebrow">در تماس بمانید</span><h2>با ناوا <em>صحبت کنید</em></h2><p>برای انتخاب فریم، همکاری یا پرسش درباره سفارش، پیام خود را برای ما بنویسید.</p></div>
        <ContactForm />
      </section>
      <div className="shell footer-bottom">
        <span>© ۱۴۰۳ ناوا. تمام حقوق محفوظ است.</span>
        <span>طراحی شده برای نگاه‌های متمایز</span>
      </div>
    </footer>
  );
}
