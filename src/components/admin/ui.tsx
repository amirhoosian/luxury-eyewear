"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { WarningCircle, X } from "@phosphor-icons/react";

/* --------------------------------- Toast ها --------------------------------- */

type Toast = { id: number; kind: "success" | "error"; text: string };

const ToastContext = createContext<{ push: (kind: Toast["kind"], text: string) => void } | undefined>(undefined);

export function AdminToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const push = useCallback((kind: Toast["kind"], text: string) => {
    const id = Date.now() + Math.random();
    setToasts((current) => [...current, { id, kind, text }]);
  }, []);

  useEffect(() => {
    if (toasts.length === 0) return;
    const timer = setTimeout(() => setToasts((current) => current.slice(1)), 4200);
    return () => clearTimeout(timer);
  }, [toasts]);

  const value = useMemo(() => ({ push }), [push]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="admin-toasts" aria-live="polite">
        {toasts.map((toast) => (
          <div key={toast.id} className={`admin-toast ${toast.kind === "error" ? "is-error" : ""}`} role="status">
            <span>{toast.text}</span>
            <button type="button" aria-label="بستن پیام" onClick={() => setToasts((current) => current.filter((item) => item.id !== toast.id))}>
              <X size={13} aria-hidden="true" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useAdminToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error("useAdminToast باید داخل AdminToastProvider استفاده شود.");
  return context;
}

/* ------------------------------- نشست مدیر ---------------------------------- */

export type AdminRole = "owner" | "manager";

export type AdminSession = { name: string; email: string; role: AdminRole };

const SessionContext = createContext<AdminSession | undefined>(undefined);

export function AdminSessionProvider({ session, children }: { session: AdminSession; children: ReactNode }) {
  return <SessionContext.Provider value={session}>{children}</SessionContext.Provider>;
}

export function useAdminSession(): AdminSession {
  const context = useContext(SessionContext);
  if (!context) throw new Error("useAdminSession باید داخل AdminSessionProvider استفاده شود.");
  return context;
}

/* ------------------------------ عناصر مشترک صفحه ------------------------------ */

export function SectionHeader({ eyebrow, title, action, onAction, actionDisabled }: {
  eyebrow: string;
  title: string;
  action?: string;
  onAction?: () => void;
  actionDisabled?: boolean;
}) {
  return (
    <div className="admin-section-header">
      <div>
        <span className="admin-eyebrow">{eyebrow}</span>
        <h2>{title}</h2>
      </div>
      {action && (
        <button className="admin-primary-button" type="button" onClick={onAction} disabled={actionDisabled}>
          {action}
        </button>
      )}
    </div>
  );
}

export function LoadingState({ label = "در حال خواندن اطلاعات…" }: { label?: string }) {
  return (
    <div className="admin-state" role="status">
      <span className="admin-state-spinner" aria-hidden="true" />
      <p>{label}</p>
    </div>
  );
}

export function EmptyState({ title, hint, action, onAction }: {
  title: string;
  hint?: string;
  action?: string;
  onAction?: () => void;
}) {
  return (
    <div className="admin-empty">
      <span className="admin-empty-mark" aria-hidden="true">O</span>
      <strong>{title}</strong>
      {hint && <p>{hint}</p>}
      {action && (
        <button className="admin-secondary-button" type="button" onClick={onAction}>
          {action}
        </button>
      )}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="admin-state is-error" role="alert">
      <WarningCircle size={22} aria-hidden="true" />
      <p>{message}</p>
      {onRetry && (
        <button className="admin-secondary-button" type="button" onClick={onRetry}>
          تلاش دوباره
        </button>
      )}
    </div>
  );
}

const pillKind: Record<string, string> = {
  published: "status-active",
  paid: "status-active",
  approved: "status-active",
  delivered: "status-active",
  active: "status-active",
  in_stock: "status-active",
  pending_payment: "status-warning",
  payment_review: "status-warning",
  awaiting_payment: "status-warning",
  receipt_submitted: "status-warning",
  payment_rejected: "status-danger",
  awaiting_review: "status-warning",
  processing: "status-warning",
  preparing: "status-warning",
  ready_to_ship: "status-warning",
  shipped: "status-active",
  scheduled: "status-warning",
  draft: "status-muted",
  archived: "status-muted",
  cancelled: "status-muted",
  expired: "status-muted",
  out_of_stock: "status-muted",
  rejected: "status-danger",
  refunded: "status-danger",
  suspended: "status-danger",
  failed: "status-danger",
};

export function StatusPill({ value, label }: { value: string; label: string }) {
  return <span className={`status-pill ${pillKind[value] ?? "status-muted"}`}>{label}</span>;
}

/**
 * دکمهٔ تأیید دومرحله‌ای برای کارهای حساس؛ از window.confirm اجتناب می‌کند و
 * تعامل واضح فارسی می‌دهد.
 */
export function ConfirmButton({ label, confirmLabel, message, onConfirm, disabled, danger = true }: {
  label: string;
  confirmLabel: string;
  message: string;
  onConfirm: () => void;
  disabled?: boolean;
  danger?: boolean;
}) {
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    if (!confirming) return;
    const timer = setTimeout(() => setConfirming(false), 6000);
    return () => clearTimeout(timer);
  }, [confirming]);

  if (!confirming) {
    return (
      <button className={`admin-text-button ${danger ? "danger" : ""}`} type="button" disabled={disabled} onClick={() => setConfirming(true)}>
        {label}
      </button>
    );
  }
  return (
    <span className="admin-confirm-inline" role="alertdialog" aria-label={message}>
      <small>{message}</small>
      <button className="admin-text-button danger" type="button" onClick={() => { setConfirming(false); onConfirm(); }}>
        {confirmLabel}
      </button>
      <button className="admin-text-button" type="button" onClick={() => setConfirming(false)}>
        انصراف
      </button>
    </span>
  );
}
