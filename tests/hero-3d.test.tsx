import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import Hero from "@/components/Hero";

afterEach(cleanup);

describe("Hero", () => {
  it("keeps the collection, contact, and try-on destinations", () => {
    render(<Hero />);
    expect(screen.getByRole("link", { name: /مشاهده کلکسیون/ })).toHaveAttribute("href", "#collection");
    expect(screen.getByRole("link", { name: /تماس با ما/ })).toHaveAttribute("href", "#contact");
    expect(screen.getByRole("link", { name: /تست مجازی هوشمند/ })).toHaveAttribute("href", "#try-on");
  });

  it("falls back to the static poster when WebGL is unavailable", async () => {
    render(<Hero />);
    expect(screen.getByRole("heading", { level: 1, name: /نگاه‌های متمایز/ })).toBeInTheDocument();
    const poster = await screen.findByRole("img", { name: /طرح گرافیکی عینک آفتابی/ }, { timeout: 4000 });
    expect(poster).toHaveAttribute("src", "/hero-eyewear-fallback.svg");
  });
});
