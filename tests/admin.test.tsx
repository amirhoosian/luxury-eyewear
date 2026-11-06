import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import AdminShell from "@/components/admin/AdminShell";
import { AdminSessionProvider, AdminToastProvider, type AdminSession } from "@/components/admin/ui";
import {
  allowedOrderTransitions,
  formatDiscountValue,
  formatToman,
  orderStatusLabels,
  toFaDigits,
} from "@/lib/admin/labels";

vi.mock("next/navigation", () => ({
  usePathname: () => "/admin",
  useRouter: () => ({ replace: vi.fn(), refresh: vi.fn(), push: vi.fn() }),
}));

afterEach(cleanup);

const ownerSession: AdminSession = { name: "آقای صاحب فروشگاه", email: "owner@example.com", role: "owner" };
const managerSession: AdminSession = { name: "مدیر نمونه", email: "manager@example.com", role: "manager" };

function renderShell(session: AdminSession) {
  return render(
    <AdminToastProvider>
      <AdminSessionProvider session={session}>
        <AdminShell session={session}>
          <p>محتوای پنل</p>
        </AdminShell>
      </AdminSessionProvider>
    </AdminToastProvider>,
  );
}

describe("admin shell", () => {
  it("shows operational sections and the session role for the owner", () => {
    renderShell(ownerSession);
    expect(screen.getByRole("link", { name: "داشبورد" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "محصولات" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "سفارش‌ها" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "مدیران فروشگاه" })).toBeInTheDocument();
    expect(screen.getByText("مالک فروشگاه")).toBeInTheDocument();
    expect(screen.getByText("محتوای پنل")).toBeInTheDocument();
  });

  it("hides owner-only sections from the manager", () => {
    renderShell(managerSession);
    expect(screen.queryByRole("link", { name: "مدیران فروشگاه" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "تنظیمات فروشگاه" })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "محصولات" })).toBeInTheDocument();
    expect(screen.getByText("مدیر فروشگاه")).toBeInTheDocument();
  });
});

describe("admin labels", () => {
  it("formats prices in the store convention", () => {
    expect(formatToman(2515000)).toBe("۲٬۵۱۵٬۰۰۰ تومان");
    expect(formatToman("1510.00")).toBe("۱٬۵۱۰ تومان");
    expect(formatToman(null)).toBe("—");
  });

  it("formats discount values per type", () => {
    expect(formatDiscountValue("percentage", "10.50")).toBe("۱۰.۵٪");
    expect(formatDiscountValue("fixed", "500.00")).toBe("۵۰۰ تومان");
  });

  it("converts digits to Persian numerals", () => {
    expect(toFaDigits(12)).toBe("۱۲");
  });

  it("mirrors the backend-enforced order transitions", () => {
    expect(allowedOrderTransitions.paid).toEqual(["processing"]);
    expect(allowedOrderTransitions.processing).toEqual(["shipped"]);
    expect(allowedOrderTransitions.pending_payment).toEqual(["cancelled"]);
    expect(allowedOrderTransitions.delivered).toEqual([]);
    expect(orderStatusLabels.paid).toBe("پرداخت شده");
  });
});
