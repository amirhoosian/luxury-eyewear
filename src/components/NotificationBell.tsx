"use client";

import { useCallback, useEffect, useState } from "react";
import { ArrowUpRight, Bell, BellRinging, Check, X } from "@phosphor-icons/react";
import type { AdminAnnouncement } from "@/types/admin";
import { toFaDigits } from "@/lib/admin/labels";

const DISMISS_KEY = "onyx_announcement_dismissed";

function readDismissed(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const stored = JSON.parse(localStorage.getItem(DISMISS_KEY) ?? "[]");
    return Array.isArray(stored) ? stored : [];
  } catch {
    return [];
  }
}

function formatDate(value: string): string {
  try {
    return new Intl.DateTimeFormat("fa-IR", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
  } catch {
    return value;
  }
}

/**
 * Notification bell + panel for active store announcements.
 * Reuses the existing `onyx/v1` announcement API and the same per-visitor
 * dismissal state as the announcement bar. No new notification backend.
 */
export default function NotificationBell() {
  const [items, setItems] = useState<AdminAnnouncement[]>([]);
  const [dismissed, setDismissed] = useState<string[]>(readDismissed);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isOpen, setIsOpen] = useState(false);

  const load = useCallback(async () => {
    try {
      const response = await fetch("/api/announcements", { cache: "no-store" });
      const data = (await response.json().catch(() => null)) as { announcements?: AdminAnnouncement[]; message?: string } | null;
      if (!response.ok) throw new Error(data?.message ?? "خواندن اعلان‌ها ناموفق بود.");
      setItems(data?.announcements ?? []);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "خواندن اعلان‌ها ناموفق بود.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial fetch after mount
    void load();
  }, [load]);

  useEffect(() => {
    const syncDismissed = () => setDismissed(readDismissed());
    const onStorage = () => {
      syncDismissed();
      void load();
    };
    window.addEventListener("onyx-announcement-change", syncDismissed);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener("onyx-announcement-change", syncDismissed);
      window.removeEventListener("storage", onStorage);
    };
  }, [load]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [isOpen]);

  const unread = items.filter((item) => !dismissed.includes(item.id)).length;

  const toggle = () => {
    if (!isOpen) {
      setLoading(true);
      setError(null);
      void load();
    }
    setIsOpen((open) => !open);
  };

  const markRead = (id: string) => {
    const next = Array.from(new Set([...readDismissed(), id]));
    try {
      localStorage.setItem(DISMISS_KEY, JSON.stringify(next));
    } catch {
      /* ignore storage errors */
    }
    setDismissed(next);
    window.dispatchEvent(new Event("onyx-announcement-change"));
  };

  return (
    <div className="notification-wrap">
      <button
        className="icon-button nav-icon-trigger notification-bell"
        type="button"
        onClick={toggle}
        aria-label={unread > 0 ? `${toFaDigits(unread)} اعلان خوانده‌نشده` : "اعلان‌ها"}
        aria-expanded={isOpen}
        aria-haspopup="dialog"
      >
        {unread > 0 ? (
          <BellRinging size={19} weight="regular" aria-hidden="true" />
        ) : (
          <Bell size={19} weight="regular" aria-hidden="true" />
        )}
        {unread > 0 && <span className="notification-badge" aria-hidden="true">{unread > 9 ? "۹+" : toFaDigits(unread)}</span>}
      </button>

      {isOpen && (
        <>
          <button
            className="notification-dismiss-layer"
            type="button"
            aria-label="بستن پنل اعلان‌ها"
            onClick={() => setIsOpen(false)}
          />
          <div className="notification-panel" role="dialog" aria-label="اعلان‌ها">
            <header className="notification-panel-head">
              <div>
                <span className="notification-panel-eyebrow">ONYX SHOP</span>
                <h3>اعلان‌ها</h3>
              </div>
              {unread > 0 && <span className="notification-panel-count">{toFaDigits(unread)} خوانده‌نشده</span>}
              <button
                className="notification-panel-close"
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="بستن"
              >
                <X size={16} weight="bold" aria-hidden="true" />
              </button>
            </header>

            <div className="notification-panel-body">
              {loading && <div className="notification-state">در حال خواندن اعلان‌ها…</div>}
              {!loading && error && <div className="notification-state is-error">{error}</div>}
              {!loading && !error && items.length === 0 && (
                <div className="notification-empty">
                  <span className="notification-empty-mark" aria-hidden="true"><Bell size={26} weight="regular" /></span>
                  <strong>در حال حاضر اعلان جدیدی ندارید</strong>
                  <p>اعلان‌های منتشرشده در این بخش نمایش داده می‌شوند.</p>
                </div>
              )}
              {!loading && !error && items.map((item) => {
                const isRead = dismissed.includes(item.id);
                return (
                  <article key={item.id} className={`notification-item ${isRead ? "is-read" : "is-unread"}`}>
                    <div className="notification-item-head">
                      <strong>{item.title}</strong>
                      {!isRead && <span className="notification-unread-dot" aria-label="خوانده‌نشده" />}
                    </div>
                    <p>{item.message}</p>
                    <div className="notification-item-foot">
                      <time>{formatDate(item.date_created)}</time>
                      <div className="notification-item-actions">
                        {item.link && (
                          <a href={item.link} target="_blank" rel="noreferrer" onClick={() => markRead(item.id)}>
                            {item.link_text || "مشاهده"} <ArrowUpRight size={12} weight="bold" aria-hidden="true" />
                          </a>
                        )}
                        {!isRead && (
                          <button type="button" onClick={() => markRead(item.id)}>
                            <Check size={12} weight="bold" aria-hidden="true" /> خواندم
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
}