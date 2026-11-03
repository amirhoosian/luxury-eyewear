import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import AppearanceControls from "@/components/AppearanceControls";
import { AppearanceProvider } from "@/context/AppearanceContext";

afterEach(() => {
  cleanup();
  localStorage.clear();
  delete document.documentElement.dataset.theme;
  delete document.documentElement.dataset.accent;
});

describe("appearance controls", () => {
  it("persists the selected theme and accent palette", async () => {
    render(<AppearanceProvider><AppearanceControls /></AppearanceProvider>);

    fireEvent.click(screen.getByRole("button", { name: "فعال کردن پوسته روشن" }));
    fireEvent.click(screen.getByRole("button", { name: "پالت زمردی" }));

    await waitFor(() => {
      expect(document.documentElement.dataset.theme).toBe("light");
      expect(document.documentElement.dataset.accent).toBe("emerald");
      expect(localStorage.getItem("nava-theme")).toBe("light");
      expect(localStorage.getItem("nava-accent")).toBe("emerald");
    });
  });
});
