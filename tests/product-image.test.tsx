import React from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import ProductImage from "@/components/ProductImage";

vi.mock("next/image", () => ({
  default: (props: React.ComponentProps<"img"> & { fill?: boolean; priority?: boolean; sizes?: string }) => {
    const { fill: fillProp, priority: priorityProp, sizes: sizesProp, ...imageProps } = props;
    void fillProp;
    void priorityProp;
    void sizesProp;
    return React.createElement("img", { ...imageProps, alt: imageProps.alt ?? "" });
  },
}));

afterEach(cleanup);

describe("ProductImage", () => {
  it("shows loading, fallback, and manual retry states without looping", () => {
    render(<div style={{ position: "relative", height: 200 }}><ProductImage src="/broken.jpg" alt="سهند مشکی" productName="سهند مشکی" fill /></div>);
    const image = screen.getByRole("img", { name: "سهند مشکی" });

    expect(screen.getByRole("img", { name: "سهند مشکی" })).toBeInTheDocument();
    fireEvent.error(image);
    expect(screen.getByRole("button", { name: /تلاش دوباره برای تصویر سهند مشکی/ })).toBeInTheDocument();
    expect(screen.queryByRole("img", { name: "سهند مشکی" })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /تلاش دوباره/ }));
    expect(screen.getByRole("img", { name: "سهند مشکی" })).toBeInTheDocument();
    fireEvent.error(screen.getByRole("img", { name: "سهند مشکی" }));
    expect(screen.getByRole("button", { name: /تلاش دوباره/ })).toBeInTheDocument();
  });

  it("resets loading and error state when the source changes", () => {
    const { rerender } = render(<div style={{ position: "relative", height: 200 }}><ProductImage src="/broken-a.jpg" alt="تصویر" fill /></div>);
    fireEvent.error(screen.getByRole("img", { name: "تصویر" }));
    expect(screen.getByRole("button", { name: /تلاش دوباره/ })).toBeInTheDocument();

    rerender(<div style={{ position: "relative", height: 200 }}><ProductImage src="/new-image.jpg" alt="تصویر" fill /></div>);
    expect(screen.getByRole("img", { name: "تصویر" })).toHaveAttribute("src", "/new-image.jpg");
    expect(screen.queryByRole("button", { name: /تلاش دوباره/ })).not.toBeInTheDocument();
  });
});
