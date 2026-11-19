import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import NotificationBell from "@/components/NotificationBell";

const announcement = {
  id: "1",
  title: "عنوان اعلان",
  message: "متن اعلان",
  image: null,
  link: "https://example.com",
  link_text: "مشاهده",
  priority: 0,
  style: "default" as const,
  published: true,
  status: "published" as const,
  starts_at: null,
  ends_at: null,
  date_created: "2026-11-18T10:00:00Z",
  updated_at: "2026-11-18T10:00:00Z",
};

beforeEach(() => {
  localStorage.clear();
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
    ok: true,
    json: async () => ({ announcements: [announcement] }),
  }));
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  localStorage.clear();
});

describe("NotificationBell", () => {
  it("opens a panel with the announcement and shows an unread badge", async () => {
    render(<NotificationBell />);
    const bell = await screen.findByRole("button", { name: /اعلان/ });
    expect(bell).toHaveTextContent("۱");

    fireEvent.click(bell);

    expect(await screen.findByRole("dialog", { name: "اعلان‌ها" })).toBeInTheDocument();
    expect(screen.getByText("عنوان اعلان")).toBeInTheDocument();
    expect(screen.getByText("متن اعلان")).toBeInTheDocument();
    expect(screen.getByText("خواندم")).toBeInTheDocument();
  });

  it("shows the designed empty state when there are no announcements", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ announcements: [] }),
    }));

    render(<NotificationBell />);
    fireEvent.click(await screen.findByRole("button", { name: /اعلان/ }));

    expect(await screen.findByText("در حال حاضر اعلان جدیدی ندارید")).toBeInTheDocument();
  });

  it("marks an announcement as read and clears the badge", async () => {
    render(<NotificationBell />);
    const bell = await screen.findByRole("button", { name: /اعلان/ });
    expect(bell).toHaveTextContent("۱");

    fireEvent.click(bell);
    fireEvent.click(await screen.findByRole("button", { name: /خواندم/ }));

    await waitFor(() => expect(bell).not.toHaveTextContent("۱"));
  });

  it("closes on Escape", async () => {
    render(<NotificationBell />);
    fireEvent.click(await screen.findByRole("button", { name: /اعلان/ }));
    expect(await screen.findByRole("dialog")).toBeInTheDocument();

    fireEvent.keyDown(document, { key: "Escape" });

    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("closes on outside click", async () => {
    render(<NotificationBell />);
    fireEvent.click(await screen.findByRole("button", { name: /اعلان/ }));
    expect(await screen.findByRole("dialog")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "بستن پنل اعلان‌ها" }));

    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });
});