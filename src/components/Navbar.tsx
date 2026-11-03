"use client";

import Link from "next/link";
import { useState } from "react";
import AppearanceControls from "@/components/AppearanceControls";
import { useCart } from "@/context/CartContext";
import { ShoppingBagOpen } from "@phosphor-icons/react";

const links = [
  { href: "/#collection", label: "کلکسیون" },
  { href: "/#categories", label: "دستهبندیها" },
  { href: "/#story", label: "داستان ما" },
];

export default function Navbar() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const { totalItems, openCart } = useCart();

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

        <Link className="wordmark" href="/" aria-label="ناوا، صفحه اصلی">
          <span className="wordmark-mark">N</span>
          <span>ناوا</span>
        </Link>

        <nav
          className={`main-nav ${isMenuOpen ? "is-open" : ""}`}
          aria-label="منوی اصلی"
        >
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setIsMenuOpen(false)}
            >
              {link.label}
            </Link>
          ))}
          <button
            className="mobile-cart-trigger"
            type="button"
            onClick={() => { setIsMenuOpen(false); openCart(); }}
            aria-label={`باز کردن سبد خرید، ${totalItems} کالا`}
          >
            <span>سبد خرید</span>
            <span className="mobile-cart-meta">
              <ShoppingBagOpen size={18} weight="regular" aria-hidden="true" />
              <span className="cart-count" aria-label={`${totalItems} کالا در سبد`}>{totalItems}</span>
            </span>
          </button>
        </nav>

        <div className="nav-actions flex flex-col gap-1">
          <button
            className="cart-trigger desktop-cart-trigger"
            type="button"
            onClick={openCart}
            aria-label="باز کردن سبد خرید"
          >
            <span>سبد</span>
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
    </header>
  );
}
