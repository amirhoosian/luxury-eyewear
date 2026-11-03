"use client";

import { useAppearance, type AccentPalette } from "@/context/AppearanceContext";

const palettes: { key: AccentPalette; label: string }[] = [
  { key: "champagne", label: "شامپاین" },
  { key: "emerald", label: "زمردی" },
  { key: "burgundy", label: "بورگاندی" },
  { key: "ice", label: "آبی یخی" },
  { key: "violet", label: "بنفش" },
];

export default function AppearanceControls({ compact = false }: { compact?: boolean }) {
  const { theme, accent, setTheme, setAccent } = useAppearance();

  return (
    <div className={`appearance-controls ${compact ? "is-compact" : ""}`} aria-label="تنظیمات ظاهر">
      <button className="theme-toggle" type="button" onClick={() => setTheme(theme === "dark" ? "light" : "dark")} aria-label={theme === "dark" ? "فعال کردن پوسته روشن" : "فعال کردن پوسته تیره"}>
        <span aria-hidden="true">{theme === "dark" ? "☼" : "☾"}</span>
        {!compact && <span>{theme === "dark" ? "تیره" : "روشن"}</span>}
      </button>
      <div className="palette-picker" aria-label="پالت رنگی">
        {palettes.map((palette) => (
          <button
            className={`palette-swatch palette-${palette.key} ${accent === palette.key ? "is-selected" : ""}`}
            key={palette.key}
            type="button"
            onClick={() => setAccent(palette.key)}
            aria-label={`پالت ${palette.label}`}
            aria-pressed={accent === palette.key}
          />
        ))}
      </div>
    </div>
  );
}
