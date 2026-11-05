"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { useSession } from "@/context/SessionContext";
import { SignOut } from "@phosphor-icons/react";

const accountLinks = [
  { href: "/account", label: "پروفایل" },
  { href: "/account/orders", label: "سفارش‌ها" },
  { href: "/account/settings", label: "تنظیمات" },
];

export default function AccountShell({ children }: { children: ReactNode }) {
  const { user, status, signOut } = useSession();
  const pathname = usePathname();

  if (status === "loading") {
    return (
      <main className="account-page shell">
        <p className="form-message" role="status">در حال بررسی نشست…</p>
      </main>
    );
  }

  if (!user) {
    return (
      <main className="account-page shell">
        <div className="empty-state">
          <strong>برای مشاهده حساب کاربری وارد شوید.</strong>
          <p>اطلاعات حساب و سفارش‌ها فقط برای صاحب حساب نمایش داده می‌شود.</p>
          <Link className="button button-light" href="/login">ورود به حساب</Link>
        </div>
      </main>
    );
  }

  return (
    <main className="account-page shell">
      <header className="page-heading">
        <span className="eyebrow">حساب کاربری</span>
        <h1>{[user.firstName, user.lastName].filter(Boolean).join(" ") || user.email}</h1>
        <p>{user.email}</p>
      </header>
      <div className="account-layout">
        <nav className="account-nav" aria-label="بخش‌های حساب">
          {accountLinks.map((link) => (
            <Link key={link.href} href={link.href} className={pathname === link.href ? "is-active" : ""} aria-current={pathname === link.href ? "page" : undefined}>
              {link.label}
            </Link>
          ))}
          <button className="account-signout" type="button" onClick={() => void signOut()}>
            <SignOut size={16} weight="regular" aria-hidden="true" /> خروج از حساب
          </button>
        </nav>
        <div className="account-content">{children}</div>
      </div>
    </main>
  );
}
