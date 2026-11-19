import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AdminToastProvider } from "@/components/admin/ui";
import BrandVideoSettings from "@/components/admin/BrandVideoSettings";

const getBrandVideoSettings = vi.fn();
const saveBrandVideoSettings = vi.fn();

vi.mock("@/services/admin", () => ({
  getBrandVideoSettings: () => getBrandVideoSettings(),
  saveBrandVideoSettings: (input: unknown) => saveBrandVideoSettings(input),
  uploadMedia: vi.fn(),
}));

const config = {
  enabled: true,
  title: "عنوان",
  description: "توضیح",
  videoUrl: "",
  posterUrl: "",
  updatedAt: null,
  isDefault: true,
};

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("BrandVideoSettings admin", () => {
  it("loads and saves the brand video title", async () => {
    getBrandVideoSettings.mockResolvedValue({ config });
    saveBrandVideoSettings.mockResolvedValue({ config: { ...config, title: "عنوان جدید" } });

    render(
      <AdminToastProvider>
        <BrandVideoSettings />
      </AdminToastProvider>,
    );

    const input = await screen.findByDisplayValue("عنوان");
    fireEvent.change(input, { target: { value: "عنوان جدید" } });
    fireEvent.click(screen.getByRole("button", { name: "ذخیره ویدیوی برند" }));

    await waitFor(() =>
      expect(saveBrandVideoSettings).toHaveBeenCalledWith(
        expect.objectContaining({ action: "save", title: "عنوان جدید" }),
      ),
    );
  });

  it("resets to the default video", async () => {
    getBrandVideoSettings.mockResolvedValue({ config });
    saveBrandVideoSettings.mockResolvedValue({ config });

    render(
      <AdminToastProvider>
        <BrandVideoSettings />
      </AdminToastProvider>,
    );

    await screen.findByDisplayValue("عنوان");
    fireEvent.click(screen.getByRole("button", { name: /بازگردانی ویدیوی پیش‌فرض/ }));

    await waitFor(() => expect(saveBrandVideoSettings).toHaveBeenCalledWith({ action: "reset" }));
  });
});