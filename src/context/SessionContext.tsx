"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

export type SessionUser = { id: string; email: string; firstName: string; lastName: string };

export type SessionContextValue = {
  user: SessionUser | null;
  /** loading تا پایان بررسی اولیه نشست؛ برای صفحات محافظت‌شده استفاده می‌شود. */
  status: "loading" | "authenticated" | "guest";
  signIn: (user: SessionUser) => void;
  signOut: () => Promise<void>;
  reload: () => Promise<void>;
};

const SessionContext = createContext<SessionContextValue | undefined>(undefined);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [status, setStatus] = useState<SessionContextValue["status"]>("loading");

  const reload = useCallback(async () => {
    try {
      const response = await fetch("/api/auth/me", { cache: "no-store" });
      if (response.ok) {
        const payload = await response.json();
        setUser(payload.user ?? null);
        setStatus(payload.user ? "authenticated" : "guest");
        return;
      }
    } catch {
      // خطای شبکه؛ به‌عنوان مهمان نمایش داده می‌شود.
    }
    setUser(null);
    setStatus("guest");
  }, []);

  useEffect(() => {
    // نشست باید پس از نصب روی کلاینت بررسی شود؛ setStateها پس از await انجام می‌شوند.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void reload();
  }, [reload]);

  const signIn = useCallback((nextUser: SessionUser) => {
    setUser(nextUser);
    setStatus("authenticated");
  }, []);

  const signOut = useCallback(async () => {
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => undefined);
    setUser(null);
    setStatus("guest");
  }, []);

  const value = useMemo<SessionContextValue>(
    () => ({ user, status, signIn, signOut, reload }),
    [reload, signIn, signOut, status, user],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionContextValue {
  const context = useContext(SessionContext);
  if (!context) throw new Error("useSession باید داخل SessionProvider استفاده شود.");
  return context;
}
