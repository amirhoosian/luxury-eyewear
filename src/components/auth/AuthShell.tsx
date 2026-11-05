import Link from "next/link";
import type { ReactNode } from "react";

type AuthShellProps = {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer?: ReactNode;
};

export default function AuthShell({ title, subtitle, children, footer }: AuthShellProps) {
  return (
    <main className="auth-page shell">
      <div className="auth-card">
        <Link className="wordmark auth-wordmark" href="/" aria-label="ناوا، صفحه اصلی">
          <span className="wordmark-mark">N</span>
          <span>ناوا</span>
        </Link>
        <header className="auth-heading">
          <h1>{title}</h1>
          <p>{subtitle}</p>
        </header>
        {children}
        {footer && <footer className="auth-footer">{footer}</footer>}
        <p className="demo-note">نسخه نمایشی: هیچ داده‌ای به سرور ارسال نمی‌شود؛ اتصال به Directus در فاز بعد انجام می‌شود.</p>
      </div>
    </main>
  );
}
