import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import ShippingMethodForm from "@/components/admin/ShippingMethodForm";
import type { ShippingMethod, ShippingZone } from "@/lib/shipping/types";

afterEach(cleanup);

const zones: ShippingZone[] = [
  { id: 0, name: "سایر مناطق (پیش‌فرض)", order: 0, locations: [], methods: [] },
  { id: 1, name: "ایران", order: 1, locations: [{ code: "IR", type: "country" }], methods: [] },
];

const existing: ShippingMethod = {
  id: 10,
  zone_id: 0,
  zone_name: "سایر مناطق",
  method_id: "flat_rate",
  name_fa: "ارسال با پست",
  name_en: "Postal",
  description: "تحویل با پست",
  cost: "50000",
  estimated_days: "۲ روز",
  free_shipping_threshold: "500000",
  active: true,
  is_default: true,
  sort_order: 2,
  regions: ["تهران"],
  available: true,
};

describe("ShippingMethodForm", () => {
  it("submits a new method without using window.prompt", () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(<ShippingMethodForm zones={zones} submitLabel="افزودن روش ارسال" onSubmit={onSubmit} />);

    fireEvent.change(screen.getByLabelText(/نام فارسی/), { target: { value: "ارسال با پست" } });
    fireEvent.change(screen.getByLabelText(/هزینهٔ ارسال/), { target: { value: "50000" } });
    fireEvent.click(screen.getByRole("button", { name: "افزودن روش ارسال" }));

    return waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({
          zone_id: 0,
          method_id: "flat_rate",
          name_fa: "ارسال با پست",
          cost: "50000",
          active: true,
        }),
      );
    });
  });

  it("shows a field error and does not submit when the name is empty", async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(<ShippingMethodForm zones={zones} submitLabel="افزودن روش ارسال" onSubmit={onSubmit} />);

    fireEvent.click(screen.getByRole("button", { name: "افزودن روش ارسال" }));

    expect(await screen.findByText("نام فارسی روش ارسال الزامی است.")).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("rejects a negative cost", async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(<ShippingMethodForm zones={zones} submitLabel="افزودن روش ارسال" onSubmit={onSubmit} />);

    fireEvent.change(screen.getByLabelText(/نام فارسی/), { target: { value: "پست" } });
    fireEvent.change(screen.getByLabelText(/هزینهٔ ارسال/), { target: { value: "-1" } });
    fireEvent.click(screen.getByRole("button", { name: "افزودن روش ارسال" }));

    expect(await screen.findByText("هزینهٔ ارسال باید عددی نامنفی باشد.")).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("edits an existing method and preserves its zone", async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(
      <ShippingMethodForm
        zones={zones}
        initial={existing}
        submitLabel="ذخیره تغییرات"
        onSubmit={onSubmit}
      />,
    );

    fireEvent.change(screen.getByLabelText(/نام فارسی/), { target: { value: "پست پیشتاز" } });
    fireEvent.click(screen.getByRole("button", { name: "ذخیره تغییرات" }));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({
          zone_id: 0,
          name_fa: "پست پیشتاز",
          cost: "50000",
          default: true,
          active: true,
        }),
      );
    });
  });
});