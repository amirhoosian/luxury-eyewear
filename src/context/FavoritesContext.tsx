"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { FavoriteContextValue } from "@/types";

const FAVORITES_STORAGE_KEY = "nava-eyewear-favorites";
const FavoritesContext = createContext<FavoriteContextValue | undefined>(undefined);

function isValidFavorites(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

export function FavoritesProvider({ children }: { children: ReactNode }) {
  const [favorites, setFavorites] = useState<string[]>([]);
  const [hasHydrated, setHasHydrated] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(FAVORITES_STORAGE_KEY);
      const parsed: unknown = saved ? JSON.parse(saved) : [];
      if (isValidFavorites(parsed)) {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setFavorites(parsed);
      }
    } catch {
      window.localStorage.removeItem(FAVORITES_STORAGE_KEY);
    }
    setHasHydrated(true);
  }, []);

  useEffect(() => {
    if (!hasHydrated) return;
    window.localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(favorites));
  }, [favorites, hasHydrated]);

  const isFavorite = useCallback((productId: string) => favorites.includes(productId), [favorites]);

  const toggleFavorite = useCallback((productId: string) => {
    setFavorites((current) => (current.includes(productId) ? current.filter((id) => id !== productId) : [...current, productId]));
  }, []);

  const clearFavorites = useCallback(() => setFavorites([]), []);

  const value = useMemo<FavoriteContextValue>(
    () => ({ favorites, isFavorite, toggleFavorite, clearFavorites }),
    [clearFavorites, favorites, isFavorite, toggleFavorite],
  );

  return <FavoritesContext.Provider value={value}>{children}</FavoritesContext.Provider>;
}

export function useFavorites(): FavoriteContextValue {
  const context = useContext(FavoritesContext);
  if (!context) throw new Error("useFavorites باید داخل FavoritesProvider استفاده شود.");
  return context;
}
