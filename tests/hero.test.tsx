import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import Hero from "@/components/Hero";

afterEach(cleanup);

describe("Hero campaign slider", () => {
  it("keeps the collection and try-on destinations in the first slide", () => {
    render(<Hero />);
    expect(screen.getByRole("link", { name: /مشاهده کالکشن/ })).toHaveAttribute("href", "#collection");
    expect(screen.getByRole("link", { name: /تست مجازی هوشمند/ })).toHaveAttribute("href", "#try-on");
  });

  it("renders three campaign slides and the slider controls", () => {
    render(<Hero />);
    expect(screen.getByRole("heading", { level: 1, name: /نگاه‌های متمایز/ })).toBeInTheDocument();
    expect(screen.getAllByRole("article", { hidden: true })).toHaveLength(3);
    expect(screen.getByRole("button", { name: "اسلاید بعدی" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "اسلاید قبلی" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "توقف پخش خودکار" })).toBeInTheDocument();
  });

  it("moves to the next campaign slide", () => {
    render(<Hero />);
    fireEvent.click(screen.getByRole("button", { name: "اسلاید بعدی" }));
    expect(screen.getByRole("heading", { level: 1, name: /فرمی آرام/ })).toBeInTheDocument();
  });
});