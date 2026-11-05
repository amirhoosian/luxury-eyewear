"use client";

import Link from "next/link";
import { useState } from "react";
import AuthShell from "@/components/auth/AuthShell";
import { ArrowClockwise, CheckCircle } from "@phosphor-icons/react";

type VerifyState = "waiting" | "resent";

export default function VerifyEmailPanel() {
  const [state, setState] = useState<VerifyState>("waiting");
  const [isResending, setIsResending] = useState(false);

  const resend = async () => {
    setIsResending(true);
    await new Promise((resolve) => setTimeout(resolve, 900));
    setIsResending(false);
    setState("resent");
  };

  return (
    <AuthShell
      title="تأیید ایمیل"
      subtitle="وضعیت تأیید ایمیل حساب شما در این صفحه نمایش داده می‌شود."
      footer={<span>حساب ندارید؟ <Link href="/register">ثبت‌نام کنید</Link></span>}
    >
      <div className="verify-panel">
        {state === "waiting" ? (
          <>
            <p>یک پیام تأیید برای ایمیل شما فرض می‌شود که ارسال شده است. پس از تأیید، این وضعیت به‌روز می‌شود.</p>
            <button className="button button-light auth-submit" type="button" onClick={resend} disabled={isResending}>
              {isResending ? "در حال ارسال…" : <><ArrowClockwise size={17} weight="regular" aria-hidden="true" /> ارسال دوباره پیام تأیید</>}
            </button>
          </>
        ) : (
          <div className="verify-done">
            <CheckCircle size={30} weight="regular" aria-hidden="true" />
            <p>پیام تأیید دوباره ثبت شد. (نسخه نمایشی: ایمیلی ارسال نمی‌شود.)</p>
            <Link className="text-link" href="/login">بازگشت به ورود</Link>
          </div>
        )}
        <p className="demo-note">این صفحه فقط رابط کاربری وضعیت تأیید ایمیل است؛ اتصال به سرویس ایمیل در فاز Directus انجام می‌شود.</p>
      </div>
    </AuthShell>
  );
}
