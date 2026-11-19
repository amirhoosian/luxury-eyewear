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

    const footer = screen.getByRole("contentinfo");
    const footerText = footer.textContent ?? "";
    expect(footerText.indexOf("در تماس بمانید")).toBeLessThan(footerText.indexOf("آدرس فروشگاه:"));
    expect(footerText.indexOf("آدرس فروشگاه:")).toBeLessThan(footerText.indexOf("تمامی حقوق این فروشگاه محفوظ است."));
    expect(footerText.indexOf("تمامی حقوق این فروشگاه محفوظ است.")).toBeLessThan(footerText.indexOf("طراحی و توسعه توسط امیرحسین روحیان"));
    expect(screen.getAllByText("آدرس فروشگاه: تربت حیدریه، خیابان فرمانداری، جنب لوانتور سابق")).toHaveLength(1);
    expect(screen.getAllByText("صاحب فروشگاه: روحیان")).toHaveLength(1);
    expect(screen.getByRole("link", { name: "شماره تماس: 09300690733" })).toHaveAttribute("href", "tel:09300690733");
    expect(screen.getAllByRole("link", { name: "شماره تماس: 09300690733" })).toHaveLength(1);
    expect(screen.getByRole("heading", { name: /با ONYX SHOP/ })).toBeInTheDocument();
    expect(screen.getByText("تمامی حقوق این فروشگاه محفوظ است.")).toBeInTheDocument();
    expect(screen.getByText("طراحی و توسعه توسط امیرحسین روحیان")).toBeInTheDocument();
  });
});
