"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Barcode,
  BookOpen,
  ChatCircleDots,
  Cursor,
  Gear,
  List,
  Package,
  Percent,
  ShoppingBag,
  SignOut,
  Storefront,
  Users,
} from "@phosphor-icons/react";
import type { AdminSessionInfo } from "@/services/admin";

const navigation: { href: string; label: string; icon: ReactNode; ownerOnly?: boolean }[] = [
  { href: "/admin", label: "داشبورد", icon: <Cursor size={16} aria-hidden="true" /> },
  { href: "/admin/products", label: "محصولات", icon: <Package size={16} aria-hidden="true" /> },
  { href: "/admin/categories", label: "دسته‌بندی و برند", icon: <Barcode size={16} aria-hidden="true" /> },
  { href: "/admin/orders", label: "سفارش‌ها", icon: <ShoppingBag size={16} aria-hidden="true" /> },
  { href: "/admin/customers", label: "مشتریان", icon: <Users size={16} aria-hidden="true" /> },
  { href: "/admin/reviews", label: "دیدگاه‌ها", icon: <ChatCircleDots size={16} aria-hidden="true" /> },
  { href: "/admin/discounts", label: "تخفیف‌ها", icon: <Percent size={16} aria-hidden="true" /> },
  { href: "/admin/shipping", label: "ارسال", icon: <BookOpen size={16} aria-hidden="true" /> },
  { href: "/admin/settings", label: "تنظیمات فروشگاه", icon: <Gear size={16} aria-hidden="true" />, ownerOnly: true },
  { href: "/admin/managers", label: "مدیران فروشگاه", icon: <Storefront size={16} aria-hidden="true" />, ownerOnly: true },
];

const roleLabels: Record<AdminSessionInfo["role"], string> = {
  owner: "مالک فروشگاه",
  manager: "مدیر فروشگاه",
};

export default function AdminShell({ session, children }: { session: AdminSessionInfo; children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);

  const isActive = (href: string) => (href === "/admin" ? pathname === "/admin" : pathname.startsWith(href));

  const signOut = async () => {
    setIsSigningOut(true);
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => undefined);
    router.replace("/admin/login");
    router.refresh();
  };

  const visibleNavigation = navigation.filter((item) => !item.ownerOnly || session.role === "owner");

  return (
    <div className="admin-app">
      <aside className={`admin-sidebar ${isSidebarOpen ? "is-open" : ""}`}>
        <div className="admin-brand">
          <span className="wordmark-mark">N</span>
          <div>
            <strong>ناوا</strong>
            <small>پنل مدیریت فروشگاه</small>
          </div>
        </div>
        <nav className="admin-nav" aria-label="منوی مدیریت">
          {visibleNavigation.map((item) => (
            <Link
              className={isActive(item.href) ? "is-active" : ""}
              href={item.href}
              key={item.href}
              onClick={() => setIsSidebarOpen(false)}
              aria-current={isActive(item.href) ? "page" : undefined}
            >
              {item.icon}
              {item.label}
            </Link>
          ))}
        </nav>
        <Link className="admin-store-link" href="/">
          <ArrowLeft size={14} aria-hidden="true" /> بازگشت به فروشگاه
        </Link>
      </aside>
      {isSidebarOpen && (
        <button
          className="admin-sidebar-backdrop"
          type="button"
          aria-label="بستن منوی مدیریت"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}
      <main className="admin-main">
        <header className="admin-topbar">
          <button
            className="admin-mobile-menu"
            type="button"
            aria-label="باز کردن منوی مدیریت"
            onClick={() => setIsSidebarOpen(true)}
          >
            <List size={20} aria-hidden="true" />
          </button>
          <div>
            <span className="admin-session-name">{session.name}</span>
            <span className="admin-role-badge">{roleLabels[session.role]}</span>
          </div>
          <button className="admin-text-button" type="button" onClick={() => void signOut()} disabled={isSigningOut}>
            <SignOut size={14} aria-hidden="true" /> {isSigningOut ? "در حال خروج…" : "خروج"}
          </button>
        </header>
        <div className="admin-content">{children}</div>
      </main>
    </div>
  );
}
