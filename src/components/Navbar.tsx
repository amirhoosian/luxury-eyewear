"use client";

import Link from "next/link";
import { useState } from "react";
import AppearanceControls from "@/components/AppearanceControls";
import SearchOverlay from "@/components/SearchOverlay";
import { useCart } from "@/context/CartContext";
import { useFavorites } from "@/context/FavoritesContext";
import { useSession } from "@/context/SessionContext";
import { Heart, MagnifyingGlass, User } from "@phosphor-icons/react";
import { ShoppingBagOpen } from "@phosphor-icons/react";

const links = [
  { href: "/products", label: "فروشگاه" },
  { href: "/#collection", label: "کلکسیون" },
  { href: "/#categories", label: "دستهبندیها" },
  { href: "/#story", label: "داستان ما" },
];

export default function Navbar() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const { totalItems, openCart } = useCart();
  const { favorites } = useFavorites();
  const { user } = useSession();
  const accountHref = user ? "/account" : "/login";
  const accountLabel = user ? "حساب کاربری" : "ورود";

  const closeAll = () => setIsMenuOpen(false);

  return (
    <header className="site-header">
      <div className="shell nav-inner">
        <button
          className="icon-button menu-button"
          type="button"
          aria-label={isMenuOpen ? "بستن منو" : "باز کردن منو"}
          aria-expanded={isMenuOpen}
          onClick={() => setIsMenuOpen((open) => !open)}
        >
          <span />
          <span />
        </button>

        <Link className="wordmark" href="/" aria-label="ONYX SHOP، صفحه اصلی">
          <span className="wordmark-mark">O</span>
          <span>ONYX SHOP</span>
        </Link>

        <nav
          className={`main-nav ${isMenuOpen ? "is-open" : ""}`}
          aria-label="منوی اصلی"
        >
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={closeAll}
            >
              {link.label}
            </Link>
          ))}
          <Link className="main-nav-mobile-link" href={accountHref} onClick={closeAll}>
            {accountLabel}
          </Link>
        </nav>

        <div className="nav-actions">
          <div className="nav-icon-group">
            <button className="icon-button nav-icon-trigger" type="button" onClick={() => setIsSearchOpen(true)} aria-label="باز کردن جستجو">
              <MagnifyingGlass size={19} weight="regular" aria-hidden="true" />
            </button>
            <Link className="icon-button nav-icon-trigger" href="/favorites" onClick={closeAll} aria-label={`علاقه‌مندی‌ها، ${favorites.length} کالا`}>
              <Heart size={19} weight={favorites.length > 0 ? "fill" : "regular"} aria-hidden="true" />
              {favorites.length > 0 && <span className="nav-count" aria-hidden="true">{favorites.length}</span>}
            </Link>
            <Link className="icon-button nav-icon-trigger" href={accountHref} onClick={closeAll} aria-label={accountLabel}>
              <User size={19} weight="regular" aria-hidden="true" />
            </Link>
          </div>
          <div className="nav-actions-primary flex flex-col gap-1">
            <button
              className="cart-trigger"
              type="button"
              onClick={openCart}
              aria-label="باز کردن سبد خرید"
            >
              <span className="cart-label">سبد</span>
              <ShoppingBagOpen className="cart-icon" size={19} weight="regular" aria-hidden="true" />
              <span
                className="cart-count"
                aria-label={`${totalItems} کالا در سبد`}
              >
                {totalItems}
              </span>
            </button>
            <AppearanceControls compact />
          </div>
        </div>
      </div>
      {isSearchOpen && <SearchOverlay onClose={() => setIsSearchOpen(false)} />}
    </header>
  );
}
