import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { AppearanceProvider, useAppearance } from "@/context/AppearanceContext";

afterEach(() => {
  cleanup();
  localStorage.clear();
});

function ThemeProbe() {
  const { theme, accent } = useAppearance();
  return <output data-testid="appearance">{theme}:{accent}</output>;
}

describe("appearance", () => {
  it("locks the storefront to the warm light theme", () => {
    render(
      <AppearanceProvider>
        <ThemeProbe />
      </AppearanceProvider>,
    );

    expect(screen.getByTestId("appearance")).toHaveTextContent("light:champagne");
  });
});