"use client";

import { createContext, useContext, useEffect, useMemo, useSyncExternalStore, type ReactNode } from "react";

export type ThemeMode = "dark" | "light";
export type AccentPalette = "champagne" | "emerald" | "burgundy" | "ice" | "violet";

export type AppearanceContextValue = {
  theme: ThemeMode;
  accent: AccentPalette;
  setTheme: (theme: ThemeMode) => void;
  setAccent: (accent: AccentPalette) => void;
};

const THEME_KEY = "nava-theme";
const ACCENT_KEY = "nava-accent";

const defaultAppearance: AppearanceContextValue = {
  theme: "dark",
  accent: "champagne",
  setTheme: () => undefined,
  setAccent: () => undefined,
};

const AppearanceContext = createContext<AppearanceContextValue>(defaultAppearance);

function isTheme(value: string | null): value is ThemeMode {
  return value === "dark" || value === "light";
}

function isAccent(value: string | null): value is AccentPalette {
  return value === "champagne" || value === "emerald" || value === "burgundy" || value === "ice" || value === "violet";
}

function subscribeToAppearance(onChange: () => void): () => void {
  window.addEventListener("storage", onChange);
  window.addEventListener("nava-appearance-change", onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener("nava-appearance-change", onChange);
  };
}

export function AppearanceProvider({ children }: { children: ReactNode }) {
  const theme = useSyncExternalStore<ThemeMode>(
    subscribeToAppearance,
    () => { const value = window.localStorage.getItem(THEME_KEY); return isTheme(value) ? value : "dark"; },
    () => "dark" as ThemeMode,
  );
  const accent = useSyncExternalStore<AccentPalette>(
    subscribeToAppearance,
    () => { const value = window.localStorage.getItem(ACCENT_KEY); return isAccent(value) ? value : "champagne"; },
    () => "champagne" as AccentPalette,
  );

  const setTheme = (nextTheme: ThemeMode) => {
    window.localStorage.setItem(THEME_KEY, nextTheme);
    window.dispatchEvent(new Event("nava-appearance-change"));
  };
  const setAccent = (nextAccent: AccentPalette) => {
    window.localStorage.setItem(ACCENT_KEY, nextAccent);
    window.dispatchEvent(new Event("nava-appearance-change"));
  };

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    window.localStorage.setItem(THEME_KEY, theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.dataset.accent = accent;
    window.localStorage.setItem(ACCENT_KEY, accent);
  }, [accent]);

  const value = useMemo(() => ({ theme, accent, setTheme, setAccent }), [accent, theme]);
  return <AppearanceContext.Provider value={value}>{children}</AppearanceContext.Provider>;
}

export function useAppearance(): AppearanceContextValue {
  return useContext(AppearanceContext);
}
