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
  it("persists the theme and locks the storefront to the champagne accent", async () => {
    render(<AppearanceProvider><AppearanceControls /></AppearanceProvider>);

    fireEvent.click(screen.getByRole("button", { name: "فعال کردن پوسته روشن" }));

    await waitFor(() => {
      expect(document.documentElement.dataset.theme).toBe("light");
      expect(document.documentElement.dataset.accent).toBe("champagne");
      expect(localStorage.getItem("nava-theme")).toBe("light");
    });

    // The multi-colour palette picker has been removed intentionally.
    expect(screen.queryByRole("button", { name: /پالت/ })).toBeNull();
  });
});