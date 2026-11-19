import { describe, expect, it } from "vitest";
import { activeAnnouncements, announcementStatus, sortAnnouncements } from "@/lib/announcements";
import type { AdminAnnouncement } from "@/types/admin";

const NOW = Date.parse("2026-11-18T12:00:00Z");

const make = (overrides: Partial<AdminAnnouncement> = {}): AdminAnnouncement => ({
  id: "1",
  title: "Announcement",
  message: "Message",
  image: null,
  link: null,
  link_text: null,
  priority: 0,
  style: "default",
  published: true,
  status: "published",
  starts_at: null,
  ends_at: null,
  date_created: "2026-11-01T00:00:00Z",
  updated_at: "2026-11-01T00:00:00Z",
  ...overrides,
});

describe("announcementStatus", () => {
  it("returns draft when unpublished", () => {
    expect(announcementStatus({ published: false, starts_at: null, ends_at: null }, NOW)).toBe("draft");
  });

  it("returns scheduled before the start date", () => {
    expect(announcementStatus({ published: true, starts_at: "2026-11-19T00:00:00Z", ends_at: null }, NOW)).toBe("scheduled");
  });

  it("returns expired after the end date", () => {
    expect(announcementStatus({ published: true, starts_at: null, ends_at: "2026-11-17T00:00:00Z" }, NOW)).toBe("expired");
  });

  it("returns published while active", () => {
    expect(
      announcementStatus({ published: true, starts_at: "2026-11-01T00:00:00Z", ends_at: "2026-11-30T00:00:00Z" }, NOW),
    ).toBe("published");
  });

  it("returns published when no dates are set", () => {
    expect(announcementStatus({ published: true, starts_at: null, ends_at: null }, NOW)).toBe("published");
  });
});

describe("sortAnnouncements", () => {
  it("sorts by priority desc, then newest first", () => {
    const low = make({ id: "1", priority: 0, date_created: "2026-11-01T00:00:00Z" });
    const high = make({ id: "2", priority: 20, date_created: "2026-11-01T00:00:00Z" });
    const newer = make({ id: "3", priority: 10, date_created: "2026-11-10T00:00:00Z" });
    const older = make({ id: "4", priority: 10, date_created: "2026-11-05T00:00:00Z" });
    expect(sortAnnouncements([low, high, older, newer]).map((item) => item.id)).toEqual(["2", "3", "4", "1"]);
  });
});

describe("activeAnnouncements", () => {
  it("keeps only published/active items, priority-sorted", () => {
    const publishedHigh = make({ id: "1", priority: 20, published: true });
    const publishedLow = make({ id: "2", priority: 0, published: true });
    const draft = make({ id: "3", published: false });
    const scheduled = make({ id: "4", published: true, starts_at: "2026-12-01T00:00:00Z" });
    const expired = make({ id: "5", published: true, ends_at: "2026-11-01T00:00:00Z" });
    expect(
      activeAnnouncements([publishedLow, draft, scheduled, expired, publishedHigh], NOW).map((item) => item.id),
    ).toEqual(["1", "2"]);
  });

  it("returns an empty list when nothing is active", () => {
    const draft = make({ published: false });
    const expired = make({ ends_at: "2026-11-01T00:00:00Z" });
    expect(activeAnnouncements([draft, expired], NOW)).toEqual([]);
  });
});