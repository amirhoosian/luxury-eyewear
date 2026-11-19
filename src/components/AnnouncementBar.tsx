"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { ArrowUpRight, Megaphone, X } from "@phosphor-icons/react";
import type { AdminAnnouncement } from "@/types/admin";
import { sortAnnouncements } from "@/lib/announcements";

const DISMISS_KEY = "onyx_announcement_dismissed";

/**
 * Public storefront announcement bar. Reads published announcements from the
 * WordPress-backed `onyx/v1` API and lets visitors dismiss them per browser.
 */
export default function AnnouncementBar() {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const [items, setItems] = useState<AdminAnnouncement[]>([]);
  const [dismissed, setDismissed] = useState<string[]>(() => {
    if (typeof window === "undefined") return [];
    try {
      const stored = JSON.parse(localStorage.getItem(DISMISS_KEY) ?? "[]");
      return Array.isArray(stored) ? stored : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    let cancelled = false;
    fetch("/api/announcements", { cache: "no-store" })
      .then((response) => response.json())
      .then((data: { announcements?: AdminAnnouncement[] }) => {
        if (!cancelled) setItems(data.announcements ?? []);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const sync = () => {
      try {
        const stored = JSON.parse(localStorage.getItem(DISMISS_KEY) ?? "[]");
        setDismissed(Array.isArray(stored) ? stored : []);
      } catch {
        setDismissed([]);
      }
    };
    window.addEventListener("onyx-announcement-change", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("onyx-announcement-change", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const sorted = sortAnnouncements(items);
  const item = sorted.find((entry) => !dismissed.includes(entry.id));
  if (!item) return null;

  const dismiss = () => {
    const next = [...dismissed, item.id];
    setDismissed(next);
    try {
      localStorage.setItem(DISMISS_KEY, JSON.stringify(next));
    } catch {
      /* ignore storage errors */
    }
    window.dispatchEvent(new Event("onyx-announcement-change"));
  };

  return (
    <div className={`onyx-announcement-bar${isHome ? " onyx-announcement-bar--overlay" : ""} style-${item.style ?? "default"}`} role="region" aria-label="اعلان فروشگاه">
      <span className="onyx-announcement-icon" aria-hidden="true"><Megaphone size={16} weight="regular" /></span>
      {item.image && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={item.image} alt="" className="onyx-announcement-image" />
      )}
      <div className="onyx-announcement-content">
        <strong>{item.title}</strong>
        <span>{item.message}</span>
        {item.link && (
          <a href={item.link} target="_blank" rel="noreferrer">
            {item.link_text || "مشاهده"} <ArrowUpRight size={13} weight="bold" aria-hidden="true" />
          </a>
        )}
      </div>
      <button type="button" className="onyx-announcement-close" onClick={dismiss} aria-label="بستن اعلان">
        <X size={16} weight="bold" aria-hidden="true" />
      </button>
    </div>
  );
}