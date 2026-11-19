"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Barcode,
  BookOpen,
  CaretLeft,
  CaretRight,
  ChatCircleDots,
  Cursor,
  EnvelopeSimple,
  Gear,
  Headset,
  List,
  Megaphone,
  Package,
  Percent,
  ShoppingBag,
  SignOut,
  Storefront,
  TelegramLogo,
  Users,
} from "@phosphor-icons/react";
import type { AdminSessionInfo } from "@/services/admin";

type NavItem = { href: string; label: string; icon: ReactNode; ownerOnly?: boolean };
type NavSection = { title: string; items: NavItem[] };

const navSections: NavSection[] = [
  {
    title: "فروشگاه",
    items: [
      { href: "/admin", label: "داشبورد", icon: <Cursor size={18} /> },
      { href: "/admin/products", label: "محصولات", icon: <Package size={18} /> },
      { href: "/admin/categories", label: "دسته‌بندی و برند", icon: <Barcode size={18} /> },
      { href: "/admin/orders", label: "سفارش‌ها", icon: <ShoppingBag size={18} /> },
      { href: "/admin/customers", label: "مشتریان", icon: <Users size={18} /> },
      { href: "/admin/reviews", label: "دیدگاه‌ها", icon: <ChatCircleDots size={18} /> },
    ],
  },
  {
    title: "پشتیبانی و بازاریابی",
    items: [
      { href: "/admin/support", label: "پشتیبانی مشتریان", icon: <Headset size={18} />, ownerOnly: true },
      { href: "/admin/messages", label: "پیام‌ها", icon: <EnvelopeSimple size={18} />, ownerOnly: true },
      { href: "/admin/announcements", label: "اعلان‌ها", icon: <Megaphone size={18} />, ownerOnly: true },
      { href: "/admin/discounts", label: "تخفیف‌ها", icon: <Percent size={18} /> },
      { href: "/admin/shipping", label: "ارسال", icon: <BookOpen size={18} /> },
    ],
  },
  {
    title: "مدیریت",
    items: [
      { href: "/admin/telegram", label: "تلگرام", icon: <TelegramLogo size={18} />, ownerOnly: true },
      { href: "/admin/settings", label: "تنظیمات فروشگاه", icon: <Gear size={18} />, ownerOnly: true },
      { href: "/admin/managers", label: "مدیران فروشگاه", icon: <Storefront size={18} />, ownerOnly: true },
    ],
  },
];

const roleLabels: Record<AdminSessionInfo["role"], string> = {
  owner: "مالک فروشگاه",
  manager: "مدیر فروشگاه",
};

export default function AdminShell({ session, children }: { session: AdminSessionInfo; children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);

  const isActive = (href: string) => (href === "/admin" ? pathname === "/admin" : pathname.startsWith(href));

  const signOut = async () => {
    setIsSigningOut(true);
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => undefined);
    router.replace("/admin/login");
    router.refresh();
  };

  return (
    <div className={`admin-app ${isCollapsed ? "is-collapsed" : ""}`}>
      <aside className={`admin-sidebar ${isSidebarOpen ? "is-open" : ""} ${isCollapsed ? "is-collapsed" : ""}`}>
        <div className="admin-brand">
          <Image className="admin-brand-mark" src="/onyx-mark.svg" alt="" width={36} height={36} priority />
          <div className="admin-brand-text">
            <strong>ONYX SHOP</strong>
            <small>پنل مدیریت فروشگاه</small>
          </div>
          <button
            type="button"
            className="admin-collapse-button admin-collapse-sidebar"
            onClick={() => setIsCollapsed((value) => !value)}
            aria-label={isCollapsed ? "باز کردن منو" : "جمع کردن منو"}
          >
            {isCollapsed ? <CaretLeft size={16} /> : <CaretRight size={16} />}
          </button>
        </div>

        <nav className="admin-nav" aria-label="منوی مدیریت">
          {navSections.map((section) => {
            const items = section.items.filter((item) => !item.ownerOnly || session.role === "owner");
            if (items.length === 0) return null;
            return (
              <div className="admin-nav-section" key={section.title}>
                <span className="admin-nav-section-title">{section.title}</span>
                {items.map((item) => (
                  <Link
                    className={`admin-nav-link ${isActive(item.href) ? "is-active" : ""}`}
                    href={item.href}
                    key={item.href}
                    title={item.label}
                    onClick={() => setIsSidebarOpen(false)}
                    aria-current={isActive(item.href) ? "page" : undefined}
                  >
                    <span className="admin-nav-icon" aria-hidden="true">{item.icon}</span>
                    <span className="admin-nav-label">{item.label}</span>
                  </Link>
                ))}
              </div>
            );
          })}
        </nav>

        <Link className="admin-store-link" href="/">
          <span className="admin-nav-icon" aria-hidden="true"><ArrowLeft size={16} /></span>
          <span className="admin-nav-label">بازگشت به فروشگاه</span>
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
          <div className="admin-topbar-start">
            <button
              className="admin-mobile-menu"
              type="button"
              aria-label="باز کردن منوی مدیریت"
              onClick={() => setIsSidebarOpen(true)}
            >
              <List size={20} />
            </button>
            <button
              className="admin-collapse-button admin-collapse-topbar"
              type="button"
              onClick={() => setIsCollapsed((value) => !value)}
              aria-label={isCollapsed ? "باز کردن منو" : "جمع کردن منو"}
            >
              {isCollapsed ? <CaretLeft size={16} /> : <CaretRight size={16} />}
            </button>
            <div className="admin-topbar-session">
              <span className="admin-session-name">{session.name}</span>
              <span className="admin-role-badge">{roleLabels[session.role]}</span>
            </div>
          </div>
          <button className="admin-signout" type="button" onClick={() => void signOut()} disabled={isSigningOut}>
            <SignOut size={15} />
            <span>{isSigningOut ? "در حال خروج…" : "خروج"}</span>
          </button>
        </header>

        <div className="admin-content">{children}</div>
      </main>
    </div>
  );
}