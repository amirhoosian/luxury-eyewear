"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import BrandCatalogOverlay, { type CatalogHomeData } from "@/components/home/BrandCatalogOverlay";

type CatalogOverlayContextValue = {
  openCatalog: () => void;
};

const CatalogOverlayContext = createContext<CatalogOverlayContextValue | null>(null);

export function useCatalogOverlay(): CatalogOverlayContextValue {
  const context = useContext(CatalogOverlayContext);
  if (!context) throw new Error("useCatalogOverlay must be used inside CatalogOverlayProvider");
  return context;
}

export default function CatalogOverlayProvider({ children }: { children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const [data, setData] = useState<CatalogHomeData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const closeTimer = useRef<number | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/catalog/home", { cache: "no-store" });
      if (!response.ok) throw new Error("خواندن کاتالوگ برندها ممکن نشد.");
      const payload = (await response.json()) as CatalogHomeData;
      setData(payload);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "خواندن کاتالوگ برندها ممکن نشد.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial background prefetch
    void load();
  }, [load]);

  const openCatalog = useCallback(() => {
    if (closeTimer.current) {
      window.clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
    setIsClosing(false);
    setIsOpen(true);
    if (!data && !loading) void load();
  }, [data, loading, load]);

  const closeCatalog = useCallback(() => {
    setIsClosing(true);
    if (closeTimer.current) window.clearTimeout(closeTimer.current);
    closeTimer.current = window.setTimeout(() => {
      setIsOpen(false);
      setIsClosing(false);
      closeTimer.current = null;
    }, 360);
  }, []);

  useEffect(() => () => {
    if (closeTimer.current) window.clearTimeout(closeTimer.current);
  }, []);

  const value = useMemo(() => ({ openCatalog }), [openCatalog]);

  return (
    <CatalogOverlayContext.Provider value={value}>
      {children}
      {isOpen && (
        <BrandCatalogOverlay
          closing={isClosing}
          data={data}
          loading={loading}
          error={error}
          onClose={closeCatalog}
          onRetry={() => void load()}
        />
      )}
    </CatalogOverlayContext.Provider>
  );
}