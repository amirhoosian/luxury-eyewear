import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import AdminDashboard from "@/components/admin/AdminDashboard";
import { AppearanceProvider } from "@/context/AppearanceContext";

afterEach(cleanup);

describe("admin dashboard", () => {
  it("navigates between the store management sections", () => {
    render(<AppearanceProvider><AdminDashboard /></AppearanceProvider>);

    expect(screen.getByRole("heading", { name: "صبح بخیر، مدیر ناوا" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "محصولات" }));
    expect(screen.getByRole("heading", { name: "محصولات" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "ویدئوهای برند" }));
    expect(screen.getByRole("heading", { name: "ویدئوهای برند" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /پیام‌های تماس/ }));
    expect(screen.getByRole("heading", { name: "پیام‌های تماس" })).toBeInTheDocument();
  });
});
