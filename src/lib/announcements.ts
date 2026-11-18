import type { AdminAnnouncement, AnnouncementStatus } from "@/types/admin";

type AnnouncementLike = Pick<AdminAnnouncement, "published" | "starts_at" | "ends_at">;

/**
 * Compute an announcement's lifecycle status from its published flag and
 * optional start/end timestamps. Pure and timezone-tolerant (invalid/missing
 * dates are ignored).
 */
export function announcementStatus(item: AnnouncementLike, now: number = Date.now()): AnnouncementStatus {
  if (!item.published) return "draft";
  const start = item.starts_at ? new Date(item.starts_at).getTime() : null;
  const end = item.ends_at ? new Date(item.ends_at).getTime() : null;
  if (start !== null && Number.isFinite(start) && start > now) return "scheduled";
  if (end !== null && Number.isFinite(end) && end < now) return "expired";
  return "published";
}

/** Highest priority first, then newest. */
export function sortAnnouncements(items: AdminAnnouncement[]): AdminAnnouncement[] {
  return [...items].sort((a, b) => {
    const priorityDiff = (b.priority ?? 0) - (a.priority ?? 0);
    if (priorityDiff !== 0) return priorityDiff;
    return (b.date_created ?? "").localeCompare(a.date_created ?? "");
  });
}

/** Only currently published/active announcements, priority-sorted. */
export function activeAnnouncements(items: AdminAnnouncement[], now: number = Date.now()): AdminAnnouncement[] {
  return sortAnnouncements(items.filter((item) => announcementStatus(item, now) === "published"));
}