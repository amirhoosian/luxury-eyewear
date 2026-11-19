"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  BookOpen,
  Heart,
  List,
  MagnifyingGlass,
  Moon,
  ShoppingBag,
  SquaresFour,
  Storefront,
  Sun,
  Tag,
  User,
  X,
} from "@phosphor-icons/react";
import NotificationBell from "@/components/NotificationBell";
import SearchOverlay from "@/components/SearchOverlay";
import { useAppearance } from "@/context/AppearanceContext";
import { useCart } from "@/context/CartContext";
import { useFavorites } from "@/context/FavoritesContext";
import { useSession } from "@/context/SessionContext";

const links = [
  { href: "/products", label: "فروشگاه", icon: <Storefront size={18} weight="regular" aria-hidden="true" /> },
  { href: "/#collection", label: "کلکسیون", icon: <SquaresFour size={18} weight="regular" aria-hidden="true" /> },
  { href: "/#categories", label: "دسته‌بندی‌ها", icon: <Tag size={18} weight="regular" aria-hidden="true" /> },
  { href: "/#story", label: "داستان ما", icon: <BookOpen size={18} weight="regular" aria-hidden="true" /> },
];

function ThemeToggle() {
  const { theme, setTheme } = useAppearance();
  const isDark = theme === "dark";
  return (
    <button
      className="icon-button nav-icon-trigger theme-toggle"
      type="button"
      onClick={() => setTheme(isDark ? "light" : "dark")}
      aria-label={isDark ? "فعال کردن پوسته روشن" : "فعال کردن پوسته تیره"}
    >
      {isDark ? (
        <Sun size={19} weight="regular" aria-hidden="true" />
      ) : (
        <Moon size={19} weight="regular" aria-hidden="true" />
      )}
    </button>
  );
}

export default function Navbar() {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const { totalItems, openCart } = useCart();
  const { favorites } = useFavorites();
  const { user } = useSession();

  const accountHref = user ? "/account" : "/login";
  const accountLabel = user ? "حساب کاربری" : "ورود";

  const closeMenu = () => setIsMenuOpen(false);

  useEffect(() => {
    if (!isHome) return;
    const onScroll = () => setIsScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [isHome]);

  useEffect(() => {
    if (!isMenuOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsMenuOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [isMenuOpen]);

  const openSearch = () => {
    setIsSearchOpen(true);
    setIsMenuOpen(false);
  };

  return (
    <header className={`site-header${isHome ? " site-header--overlay" : ""}${isHome && isScrolled ? " is-scrolled" : ""}`}>
      <div className="shell nav-inner">
        <button
          className="icon-button menu-button"
          type="button"
          aria-label={isMenuOpen ? "بستن منو" : "باز کردن منو"}
          aria-expanded={isMenuOpen}
          aria-controls="primary-navigation"
          onClick={() => setIsMenuOpen((open) => !open)}
        >
          {isMenuOpen ? (
            <X size={20} weight="bold" aria-hidden="true" />
          ) : (
            <List size={20} weight="bold" aria-hidden="true" />
          )}
        </button>

        <Link className="wordmark" href="/" aria-label="ONYX SHOP، صفحه اصلی">
          <Image
            className="wordmark-logo wordmark-logo-full wordmark-logo-dark"
            src="/onyx-logo.svg"
            alt=""
            aria-hidden="true"
            width={160}
            height={40}
            priority
          />
          <Image
            className="wordmark-logo wordmark-logo-full wordmark-logo-light"
            src="/onyx-logo-light.svg"
            alt=""
            aria-hidden="true"
            width={160}
            height={40}
          />
          <span className="wordmark-compact">
            <Image src="/onyx-mark.svg" alt="" width={32} height={16} />
            <span>ONYX SHOP</span>
          </span>
        </Link>

        <nav
          id="primary-navigation"
          className={`main-nav ${isMenuOpen ? "is-open" : ""}`}
          aria-label="منوی اصلی"
        >
          {links.map((link) => (
            <Link key={link.href} href={link.href} onClick={closeMenu}>
              <span className="nav-link-icon" aria-hidden="true">{link.icon}</span>
              <span className="nav-link-label">{link.label}</span>
            </Link>
          ))}
          <Link className="main-nav-mobile-link" href="/favorites" onClick={closeMenu}>
            <span className="nav-link-icon" aria-hidden="true">
              <Heart size={18} weight={favorites.length > 0 ? "fill" : "regular"} />
            </span>
            <span>علاقه‌مندی‌ها</span>
            {favorites.length > 0 && <span className="nav-count" aria-hidden="true">{favorites.length}</span>}
          </Link>
          <button className="main-nav-mobile-link main-nav-mobile-button" type="button" onClick={openSearch}>
            <span className="nav-link-icon" aria-hidden="true"><MagnifyingGlass size={18} weight="regular" /></span>
            <span>جستجو</span>
          </button>
          <Link className="main-nav-mobile-link" href={accountHref} onClick={closeMenu}>
            <span className="nav-link-icon" aria-hidden="true"><User size={18} weight="regular" /></span>
            <span>{accountLabel}</span>
          </Link>
        </nav>

        <div className="nav-actions">
          <div className="nav-icon-group">
            <button
              className="icon-button nav-icon-trigger nav-search-trigger"
              type="button"
              onClick={openSearch}
              aria-label="باز کردن جستجو"
            >
              <MagnifyingGlass size={19} weight="regular" aria-hidden="true" />
            </button>
            <Link
              className="icon-button nav-icon-trigger nav-favorites-trigger"
              href="/favorites"
              onClick={closeMenu}
              aria-label={`علاقه‌مندی‌ها، ${favorites.length} کالا`}
            >
              <Heart size={19} weight={favorites.length > 0 ? "fill" : "regular"} aria-hidden="true" />
              {favorites.length > 0 && <span className="nav-count" aria-hidden="true">{favorites.length}</span>}
            </Link>
            <Link
              className="icon-button nav-icon-trigger nav-account-trigger"
              href={accountHref}
              onClick={closeMenu}
              aria-label={accountLabel}
            >
              <User size={19} weight="regular" aria-hidden="true" />
            </Link>
            <ThemeToggle />
            <NotificationBell />
          </div>
          <div className="nav-actions-primary">
            <button
              className="cart-trigger"
              type="button"
              onClick={openCart}
              aria-label="باز کردن سبد خرید"
            >
              <ShoppingBag className="cart-icon" size={20} weight="regular" aria-hidden="true" />
              <span className="cart-label">سبد</span>
              {totalItems > 0 && <span className="cart-count" aria-hidden="true">{totalItems}</span>}
            </button>
            <span className="sr-only" aria-live="polite">{totalItems} کالا در سبد خرید</span>
          </div>
        </div>
      </div>

      {isMenuOpen && (
        <button
          className="nav-backdrop"
          type="button"
          aria-label="بستن منو"
          onClick={closeMenu}
        />
      )}
      {isSearchOpen && <SearchOverlay onClose={() => setIsSearchOpen(false)} />}
    </header>
  );
}