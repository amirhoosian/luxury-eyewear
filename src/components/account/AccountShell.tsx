"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { useDemoAuth } from "@/context/DemoAuthContext";
import { SignOut } from "@phosphor-icons/react";

const accountLinks = [
  { href: "/account", label: "پروفایل" },
  { href: "/account/orders", label: "سفارش‌ها" },
  { href: "/account/settings", label: "تنظیمات" },
];

export default function AccountShell({ children }: { children: ReactNode }) {
  const { user, signOutDemo } = useDemoAuth();
  const pathname = usePathname();

  if (!user) {
    return (
      <main className="account-page shell">
        <div className="empty-state">
          <strong>برای مشاهده حساب کاربری وارد شوید.</strong>
          <p>این بخش در نسخه نمایشی با یک نشست محلی آزمایشی کار می‌کند.</p>
          <Link className="button button-light" href="/login">ورود به حساب</Link>
        </div>
      </main>
    );
  }

  return (
    <main className="account-page shell">
      <header className="page-heading">
        <span className="eyebrow">حساب کاربری</span>
        <h1>{user.name}</h1>
        <p>{user.email}</p>
      </header>
      <div className="account-layout">
        <nav className="account-nav" aria-label="بخش‌های حساب">
          {accountLinks.map((link) => (
            <Link key={link.href} href={link.href} className={pathname === link.href ? "is-active" : ""} aria-current={pathname === link.href ? "page" : undefined}>
              {link.label}
            </Link>
          ))}
          <button className="account-signout" type="button" onClick={signOutDemo}>
            <SignOut size={16} weight="regular" aria-hidden="true" /> خروج از حساب
          </button>
        </nav>
        <div className="account-content">{children}</div>
      </div>
    </main>
  );
}
