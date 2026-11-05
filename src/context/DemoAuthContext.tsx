"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { DemoAuthContextValue, DemoUser } from "@/types";

/**
 * نشست نمایشی frontend: فقط برای اینکه صفحات حساب کاربری چیزی معنادار نشان دهند.
 * هیچ احراز هویت واقعی انجام نمی‌شود؛ در فاز Directus با نشست واقعی جایگزین می‌شود.
 */
const DEMO_USER_KEY = "nava-eyewear-demo-user";
const DemoAuthContext = createContext<DemoAuthContextValue | undefined>(undefined);

function isValidDemoUser(value: unknown): value is DemoUser {
  if (typeof value !== "object" || value === null) return false;
  const candidate = value as Record<string, unknown>;
  return typeof candidate.name === "string" && typeof candidate.email === "string" && typeof candidate.phone === "string";
}

export function DemoAuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<DemoUser | null>(null);
  const [hasHydrated, setHasHydrated] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(DEMO_USER_KEY);
      const parsed: unknown = saved ? JSON.parse(saved) : null;
      if (isValidDemoUser(parsed)) {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setUser(parsed);
      }
    } catch {
      window.localStorage.removeItem(DEMO_USER_KEY);
    }
    setHasHydrated(true);
  }, []);

  useEffect(() => {
    if (!hasHydrated) return;
    if (user) window.localStorage.setItem(DEMO_USER_KEY, JSON.stringify(user));
    else window.localStorage.removeItem(DEMO_USER_KEY);
  }, [hasHydrated, user]);

  const signInDemo = useCallback((nextUser: DemoUser) => setUser(nextUser), []);
  const signOutDemo = useCallback(() => setUser(null), []);

  const value = useMemo<DemoAuthContextValue>(() => ({ user, signInDemo, signOutDemo }), [signInDemo, signOutDemo, user]);
  return <DemoAuthContext.Provider value={value}>{children}</DemoAuthContext.Provider>;
}

export function useDemoAuth(): DemoAuthContextValue {
  const context = useContext(DemoAuthContext);
  if (!context) throw new Error("useDemoAuth باید داخل DemoAuthProvider استفاده شود.");
  return context;
}
