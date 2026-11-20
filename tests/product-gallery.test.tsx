import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type React from "react";
import ProductGallery from "@/components/ProductGallery";

vi.mock("next/image", () => ({
  default: (props: React.ComponentProps<"img"> & { fill?: boolean; priority?: boolean; sizes?: string }) => {
    const { fill, priority, sizes, ...rest } = props;
    void fill;
    void priority;
    void sizes;
    void rest;
    return (
      <span
        role="img"
        aria-label={props.alt ?? ""}
        data-src={props.src}
        style={props.style as React.CSSProperties}
      />
    );
  },
}));

afterEach(cleanup);

describe("ProductGallery", () => {
  it("switches images from thumbnails, opens the lightbox and closes it with Escape", () => {
    render(<ProductGallery images={["/a.webp", "/b.webp"]} name="فریم تست" />);

    const thumbs = screen.getAllByRole("button", { name: /نمایش تصویر/ });
    expect(thumbs).toHaveLength(2);

    fireEvent.click(thumbs[1]);
    const main = screen.getAllByRole("img", { name: "فریم تست" })[0];
    expect(main.getAttribute("data-src")).toBe("/b.webp");

    fireEvent.click(main);
    expect(screen.getByRole("dialog")).toBeInTheDocument();

    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("shows the cursor zoom layer on mouse move", () => {
    const { container } = render(<ProductGallery images={["/a.webp"]} name="فریم تست" />);
    const stage = container.querySelector(".product-main-image") as HTMLElement | null;
    expect(stage).not.toBeNull();
    fireEvent.pointerMove(stage as HTMLElement, { pointerType: "mouse", clientX: 120, clientY: 120 });
    expect(container.querySelector(".zoom-layer")).toBeInTheDocument();
  });

  it("renders a graceful placeholder when there are no images", () => {
    render(<ProductGallery images={[]} name="فریم تست" />);
    expect(screen.getByText("تصویر این فریم هنوز بارگذاری نشده است.")).toBeInTheDocument();
  });
});