/**
 * ONYX SHOP brand identity (single source of truth).
 * Domain stays configurable via env; never hardcoded.
 */

export const brand = {
  name: "ONYX SHOP",
  nameFa: "اونیکس",
  tagline: "عینک‌های آفتابی با طراحی متمایز",
  title: "ONYX SHOP | عینک‌های آفتابی لوکس",
  description: "کلکسیون منتخب عینک‌های آفتابی؛ فریم‌های لوکس با طراحی مدرن و کیفیت بالا.",
  logo: "/onyx-logo.svg",
  mark: "/onyx-mark.svg",
  /** Contact email — configurable, not the purchased domain. */
  email: process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? "hello@onyx.example",
} as const;

export function siteOrigin(): string {
  return process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
}