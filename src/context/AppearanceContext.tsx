"use client";

import { createContext, useContext, useEffect, useMemo, useSyncExternalStore, type ReactNode } from "react";

export type ThemeMode = "dark" | "light";
/** ONYX SHOP uses a single luxury accent (champagne). */
export type AccentPalette = "champagne";

export type AppearanceContextValue = {
  theme: ThemeMode;
  accent: AccentPalette;
  setTheme: (theme: ThemeMode) => void;
  /** Kept for API compatibility; the accent is intentionally locked. */
  setAccent: (accent: AccentPalette) => void;
};

const THEME_KEY = "nava-theme";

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
    () => {
      const value = window.localStorage.getItem(THEME_KEY);
      return isTheme(value) ? value : "dark";
    },
    () => "dark" as ThemeMode,
  );

  // One consistent luxury accent across the storefront.
  const accent = "champagne" as const;

  const setTheme = (nextTheme: ThemeMode) => {
    window.localStorage.setItem(THEME_KEY, nextTheme);
    window.dispatchEvent(new Event("nava-appearance-change"));
  };
  const setAccent = (_nextAccent: AccentPalette) => undefined;

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    window.localStorage.setItem(THEME_KEY, theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.dataset.accent = "champagne";
  }, []);

  const value = useMemo(() => ({ theme, accent, setTheme, setAccent }), [theme]);
  return <AppearanceContext.Provider value={value}>{children}</AppearanceContext.Provider>;
}

export function useAppearance(): AppearanceContextValue {
  return useContext(AppearanceContext);
}