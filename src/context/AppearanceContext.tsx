"use client";

import { createContext, useContext, type ReactNode } from "react";

export type ThemeMode = "light";
/** ONYX SHOP uses a single luxury accent (champagne). */
export type AccentPalette = "champagne";

export type AppearanceContextValue = {
  theme: ThemeMode;
  accent: AccentPalette;
  setTheme: (theme: ThemeMode) => void;
  /** Kept for API compatibility; the accent is intentionally locked. */
  setAccent: (accent: AccentPalette) => void;
};

/**
 * The storefront is intentionally a single warm-light theme. The old
 * dark/light switch has been removed; this provider keeps the existing
 * `useAppearance()` contract for components that only read the accent.
 */
const appearance: AppearanceContextValue = {
  theme: "light",
  accent: "champagne",
  setTheme: () => undefined,
  setAccent: () => undefined,
};

const AppearanceContext = createContext<AppearanceContextValue>(appearance);

export function AppearanceProvider({ children }: { children: ReactNode }) {
  return <AppearanceContext.Provider value={appearance}>{children}</AppearanceContext.Provider>;
}

export function useAppearance(): AppearanceContextValue {
  return useContext(AppearanceContext);
}