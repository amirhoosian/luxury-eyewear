import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AdminToastProvider } from "@/components/admin/ui";
import AdminShippingPage from "@/app/admin/(panel)/shipping/page";
import type { ShippingMethod, ShippingZone } from "@/lib/shipping/types";
import {
  createShippingMethod,
  deleteShippingMethod,
  listShippingMethods,
  seedDefaultShippingMethods,
  updateShippingMethod,
} from "@/services/admin";

vi.mock("@/services/admin", () => ({
  createShippingMethod: vi.fn(),
  deleteShippingMethod: vi.fn(),
  listShippingMethods: vi.fn(),
  seedDefaultShippingMethods: vi.fn(),
  updateShippingMethod: vi.fn(),
}));

const listMock = vi.mocked(listShippingMethods);
const updateMock = vi.mocked(updateShippingMethod);
const deleteMock = vi.mocked(deleteShippingMethod);
const seedMock = vi.mocked(seedDefaultShippingMethods);
const createMock = vi.mocked(createShippingMethod);

const method: ShippingMethod = {
  id: 10,
  zone_id: 0,
  zone_name: "سایر مناطق",
  method_id: "flat_rate",
  name_fa: "ارسال با پست",
  name_en: "Postal",
  description: "تحویل با پست",
  cost: "50000",
  estimated_days: "۲ روز",
  free_shipping_threshold: null,
  active: true,
  is_default: false,
  sort_order: 1,
  regions: [],
  available: true,
};

const zones: ShippingZone[] = [{ id: 0, name: "سایر مناطق (پیش‌فرض)", order: 0, locations: [], methods: [method] }];

function renderPage() {
  return render(
    <AdminToastProvider>
      <AdminShippingPage />
    </AdminToastProvider>,
  );
}

beforeEach(() => {
  listMock.mockReset().mockResolvedValue({ zones, methods: [] });
  updateMock.mockReset().mockResolvedValue({ updated: true });
  deleteMock.mockReset().mockResolvedValue({ deleted: true });
  seedMock.mockReset().mockResolvedValue({ created: 2, skipped: false, zone_id: 0, names: ["ارسال با پست", "ارسال با پیک"] });
  createMock.mockReset().mockResolvedValue({ id: 11, zone_id: 0 });
});

afterEach(cleanup);

describe("AdminShippingPage", () => {
  it("toggles a method active state", async () => {
    renderPage();
    fireEvent.click(await screen.findByRole("button", { name: "غیرفعال کردن" }));
    await waitFor(() => {
      expect(updateMock).toHaveBeenCalledWith(10, { zone_id: 0, active: false });
    });
  });

  it("makes a method the default", async () => {
    renderPage();
    fireEvent.click(await screen.findByRole("button", { name: /تنظیم به‌عنوان پیش‌فرض/ }));
    await waitFor(() => {
      expect(updateMock).toHaveBeenCalledWith(10, { zone_id: 0, default: true });
    });
  });

  it("edits a method without window.prompt", async () => {
    renderPage();
    fireEvent.click(await screen.findByRole("button", { name: "ویرایش" }));
    fireEvent.change(screen.getByLabelText(/نام فارسی/), { target: { value: "پست پیشتاز" } });
    fireEvent.click(screen.getByRole("button", { name: "ذخیره تغییرات" }));
    await waitFor(() => {
      expect(updateMock).toHaveBeenCalledWith(
        10,
        expect.objectContaining({ zone_id: 0, name_fa: "پست پیشتاز", cost: "50000" }),
      );
    });
  });

  it("deletes after inline confirmation", async () => {
    renderPage();
    fireEvent.click(await screen.findByRole("button", { name: "حذف" }));
    fireEvent.click(await screen.findByRole("button", { name: "بله، حذف شود" }));
    await waitFor(() => {
      expect(deleteMock).toHaveBeenCalledWith(10, 0);
    });
  });

  it("seeds the default postal and courier methods", async () => {
    listMock.mockResolvedValue({ zones: [{ id: 0, name: "سایر مناطق", order: 0, locations: [], methods: [] }], methods: [] });
    renderPage();
    fireEvent.click(await screen.findByRole("button", { name: "افزودن پست و پیک" }));
    await waitFor(() => {
      expect(seedMock).toHaveBeenCalled();
    });
  });
});