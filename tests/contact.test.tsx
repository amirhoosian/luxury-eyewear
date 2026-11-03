import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import ContactForm from "@/components/ContactForm";

afterEach(cleanup);

describe("ContactForm", () => {
  it("validates required fields and email before showing demo success", async () => {
    render(<ContactForm />);

    fireEvent.click(screen.getByRole("button", { name: /ارسال پیام/ }));
    expect(screen.getByRole("alert")).toHaveTextContent("همه فیلدهای ضروری");

    fireEvent.change(screen.getByLabelText("نام و نام خانوادگی"), { target: { value: "سارا احمدی" } });
    fireEvent.change(screen.getByLabelText("ایمیل"), { target: { value: "invalid" } });
    fireEvent.change(screen.getByLabelText("موضوع"), { target: { value: "پرسش" } });
    fireEvent.change(screen.getByLabelText("پیام"), { target: { value: "سلام" } });
    fireEvent.click(screen.getByRole("button", { name: /ارسال پیام/ }));
    expect(screen.getByRole("alert")).toHaveTextContent("ایمیل معتبر");

    fireEvent.change(screen.getByLabelText("ایمیل"), { target: { value: "sara@example.com" } });
    fireEvent.click(screen.getByRole("button", { name: /ارسال پیام/ }));
    expect(await screen.findByRole("status")).toHaveTextContent("ارسال واقعی هنوز فعال نیست");
  });
});
