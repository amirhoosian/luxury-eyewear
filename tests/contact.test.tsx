import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import ContactForm from "@/components/ContactForm";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("ContactForm", () => {
  it("validates required fields and email before posting to the support inbox", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ ok: true, id: "1" }),
    });
    vi.stubGlobal("fetch", fetchMock);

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

    expect(await screen.findByRole("status")).toHaveTextContent("پیام شما با موفقیت ارسال شد");
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/messages",
      expect.objectContaining({ method: "POST" }),
    );
  });

  it("shows the server error message when the inbox rejects the message", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: false,
      json: async () => ({ message: "خطای سرور" }),
    }));

    render(<ContactForm />);
    fireEvent.change(screen.getByLabelText("نام و نام خانوادگی"), { target: { value: "سارا" } });
    fireEvent.change(screen.getByLabelText("ایمیل"), { target: { value: "sara@example.com" } });
    fireEvent.change(screen.getByLabelText("موضوع"), { target: { value: "پرسش" } });
    fireEvent.change(screen.getByLabelText("پیام"), { target: { value: "سلام" } });
    fireEvent.click(screen.getByRole("button", { name: /ارسال پیام/ }));

    expect(await screen.findByRole("alert")).toHaveTextContent("خطای سرور");
  });
});