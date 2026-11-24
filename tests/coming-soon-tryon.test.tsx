import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import ComingSoonTryOn from "@/components/ComingSoonTryOn";

afterEach(cleanup);

describe("virtual try-on coming soon section", () => {
  it("renders the announcement without a fake CTA or camera controls", () => {
    render(<ComingSoonTryOn />);

    expect(
      screen.getByRole("heading", { name: /تجربه‌ای تازه از\s*انتخاب عینک/ }),
    ).toBeInTheDocument();
    expect(screen.getByText("به‌زودی در ONYX SHOP")).toBeInTheDocument();
    expect(screen.getByText("در حال توسعه")).toBeInTheDocument();
    expect(screen.getByText(/به‌زودی می‌توانید عینک‌های موردعلاقه‌تان/)).toBeInTheDocument();
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("link")).toBeNull();
    expect(screen.queryByText(/شروع تست مجازی/)).toBeNull();
  });
});