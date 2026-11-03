import type React from "react";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import Footer from "@/components/Footer";

vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: React.ComponentProps<"a">) => <a href={href} {...props}>{children}</a>,
}));

afterEach(cleanup);

describe("Footer store identity", () => {
  it("renders the confirmed address, owner, and clickable phone number", () => {
    render(<Footer />);

    expect(screen.getByText("آدرس فروشگاه: تربت حیدریه، خیابان فرمانداری، جنب لوانتور سابق")).toBeInTheDocument();
    expect(screen.getByText("صاحب فروشگاه: روحیان")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "شماره تماس: 09300690733" })).toHaveAttribute("href", "tel:09300690733");
    expect(screen.getByRole("heading", { name: /با ناوا/ })).toBeInTheDocument();
  });
});
