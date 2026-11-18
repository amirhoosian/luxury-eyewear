"use client";

import { useCallback, useEffect, useState } from "react";
import { Bell, BellRinging } from "@phosphor-icons/react";
import type { AdminAnnouncement } from "@/types/admin";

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

/**
 * Notification bell for active store announcements. Reuses the existing
 * `onyx/v1` announcement API and the same per-visitor dismissal state as the
 * announcement bar. No new notification backend; no fake unread state.
 */
export default function NotificationBell() {
  const [items, setItems] = useState<AdminAnnouncement[]>([]);
  const [dismissed, setDismissed] = useState<string[]>([]);

  const refresh = useCallback(() => {
    setDismissed(readDismissed());
    fetch("/api/announcements", { cache: "no-store" })
      .then((response) => response.json())
      .then((data: { announcements?: AdminAnnouncement[] }) => setItems(data.announcements ?? []))
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const load = () => {
      setDismissed(readDismissed());
      fetch("/api/announcements", { cache: "no-store" })
        .then((response) => response.json())
        .then((data: { announcements?: AdminAnnouncement[] }) => {
          if (!cancelled) setItems(data.announcements ?? []);
        })
        .catch(() => undefined);
    };
    load();
    const onChange = () => {
      if (cancelled) return;
      setDismissed(readDismissed());
      void refresh();
    };
    window.addEventListener("onyx-announcement-change", onChange);
    window.addEventListener("storage", onChange);
    return () => {
      cancelled = true;
      window.removeEventListener("onyx-announcement-change", onChange);
      window.removeEventListener("storage", onChange);
    };
  }, [refresh]);

  const unread = items.filter((item) => !dismissed.includes(item.id)).length;

  const onClick = () => {
    document.querySelector(".onyx-announcement-bar")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <button
      className="icon-button nav-icon-trigger notification-bell"
      type="button"
      onClick={onClick}
      aria-label={unread > 0 ? `${unread} اعلان خوانده‌نشده` : "اعلان‌ها"}
    >
      {unread > 0 ? (
        <BellRinging size={19} weight="regular" aria-hidden="true" />
      ) : (
        <Bell size={19} weight="regular" aria-hidden="true" />
      )}
      {unread > 0 && <span className="notification-badge" aria-hidden="true">{unread > 9 ? "۹+" : unread}</span>}
    </button>
  );
}