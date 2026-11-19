"use client";

import Link from "next/link";
import AuthShell from "@/components/auth/AuthShell";
import { CheckCircle } from "@phosphor-icons/react";

/**
 * وضعیت تأیید ایمیل: بک‌اند فعلی ثبت‌نام را بدون تأیید ایمیل و با حساب فعال انجام می‌دهد؛
 * این صفحه فقط وضعیت را شفاف نشان می‌دهد و ادعای ارسال ایمیل ندارد.
 */
export default function VerifyEmailPanel() {
  return (
    <AuthShell
      title="تأیید ایمیل"
      subtitle="وضعیت تأیید ایمیل حساب شما."
      footer={<span>حساب ندارید؟ <Link href="/register">ثبت‌نام کنید</Link></span>}
    >
      <div className="verify-panel">
        <div className="verify-done">
          <CheckCircle size={30} weight="regular" aria-hidden="true" />
          <p>در فروشگاه ONYX SHOP، حساب کاربری پس از ثبت‌نام بلافاصله فعال می‌شود و نیازی به تأیید ایمیل نیست.</p>
          <Link className="text-link" href="/login">ورود به حساب</Link>
        </div>
        <p className="demo-note">در صورت فعال‌شدن تأیید ایمیلی در بک‌اند، این صفحه به جریان تأیید متصل می‌شود.</p>
      </div>
    </AuthShell>
  );
}
