"use client";

import { useAppearance } from "@/context/AppearanceContext";
import { Moon, Sun } from "@phosphor-icons/react";

/**
 * Theme control only. ONYX SHOP intentionally uses one luxury accent
 * (champagne) across the whole storefront, so there is no palette picker.
 */
export default function AppearanceControls({ compact = false }: { compact?: boolean }) {
  const { theme, setTheme } = useAppearance();

  return (
    <div className={`appearance-controls ${compact ? "is-compact" : ""}`} aria-label="تنظیمات ظاهر">
      <button
        className="theme-toggle"
        type="button"
        onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
        aria-label={theme === "dark" ? "فعال کردن پوسته روشن" : "فعال کردن پوسته تیره"}
      >
        {theme === "dark" ? <Sun size={17} weight="regular" aria-hidden="true" /> : <Moon size={17} weight="regular" aria-hidden="true" />}
        {!compact && <span>{theme === "dark" ? "تیره" : "روشن"}</span>}
      </button>
    </div>
  );
}