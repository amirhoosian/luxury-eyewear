import Image from "next/image";
import type { ReactNode } from "react";
import Wordmark from "@/components/Wordmark";

type AuthShellProps = {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer?: ReactNode;
};

export default function AuthShell({ title, subtitle, children, footer }: AuthShellProps) {
  return (
    <main className="auth-page shell">
      <div className="auth-shell">
        <aside className="auth-editorial">
          <Image
            src="/images/hero/onyx-campaign-hero.jpg"
            alt=""
            aria-hidden="true"
            fill
            sizes="(max-width: 900px) 100vw, 52vw"
            loading="lazy"
          />
          <span className="auth-editorial-overlay" aria-hidden="true" />
          <span className="auth-editorial-index" aria-hidden="true">
            ۰۱ / ۰۳
          </span>
          <div className="auth-editorial-copy">
            <span className="eyebrow">ONYX SHOP</span>
            <p className="auth-editorial-title">
              Vision <em>Beyond</em> Limits
            </p>
            <span className="auth-editorial-note">فرم‌هایی برای نگاه کردن، ماندن و به یاد آوردن.</span>
          </div>
        </aside>

        <div className="auth-card">
          <Wordmark className="auth-wordmark" />
          <header className="auth-heading">
            <h1>{title}</h1>
            <p>{subtitle}</p>
          </header>
          {children}
          {footer && <footer className="auth-footer">{footer}</footer>}
        </div>
      </div>
    </main>
  );
}
