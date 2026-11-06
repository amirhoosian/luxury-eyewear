"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { ConfirmButton, EmptyState, ErrorState, LoadingState, SectionHeader, StatusPill, useAdminToast } from "@/components/admin/ui";
import { discountTypeLabels, formatDateFa, formatDiscountValue, toFaDigits } from "@/lib/admin/labels";
import { createDiscount, deleteDiscount, listDiscounts, updateDiscount } from "@/services/admin";
import type { AdminDiscount } from "@/types/admin";

/** مدیریت کدهای تخفیف — مطابق قواعد بک‌اند (درصد یا مبلغ ثابت، محدودیت استفاده). */
export default function AdminDiscountsPage() {
  const toast = useAdminToast();
  const [discounts, setDiscounts] = useState<AdminDiscount[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [form, setForm] = useState({
    code: "",
    discount_type: "percentage" as "percentage" | "fixed",
    value: "",
    minimum_order_value: "",
    expires_at: "",
    usage_limit: "",
    per_customer_limit: "",
  });

  const load = useCallback(async () => {
    try {
      const result = await listDiscounts();
      setDiscounts(result.discounts);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "خواندن تخفیف‌ها ناموفق بود.");
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- بارگذاری اولیهٔ داده‌ها پس از نصب
    void load();
  }, [load]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const value = Number(form.value);
    if (!form.code.trim()) {
      toast.push("error", "کد تخفیف الزامی است.");
      return;
    }
    if (!Number.isFinite(value) || value <= 0 || (form.discount_type === "percentage" && value > 100)) {
      toast.push("error", form.discount_type === "percentage" ? "درصد تخفیف باید بین ۱ تا ۱۰۰ باشد." : "مقدار تخفیف باید بزرگ‌تر از صفر باشد.");
      return;
    }
    setIsSaving(true);
    try {
      await createDiscount({
        code: form.code.trim(),
        discount_type: form.discount_type,
        value,
        minimum_order_value: form.minimum_order_value ? Number(form.minimum_order_value) : 0,
        expires_at: form.expires_at || null,
        usage_limit: form.usage_limit ? Number(form.usage_limit) : null,
        per_customer_limit: form.per_customer_limit ? Number(form.per_customer_limit) : null,
        active: true,
      });
      toast.push("success", "کد تخفیف ساخته شد.");
      setForm({ code: "", discount_type: form.discount_type, value: "", minimum_order_value: "", expires_at: "", usage_limit: "", per_customer_limit: "" });
      await load();
    } catch (cause) {
      toast.push("error", cause instanceof Error ? cause.message : "ایجاد کد تخفیف ناموفق بود.");
    } finally {
      setIsSaving(false);
    }
  };

  const toggleActive = async (discount: AdminDiscount) => {
    try {
      await updateDiscount(discount.id, { active: !discount.active });
      await load();
    } catch (cause) {
      toast.push("error", cause instanceof Error ? cause.message : "تغییر وضعیت ناموفق بود.");
    }
  };

  const remove = async (discount: AdminDiscount) => {
    try {
      await deleteDiscount(discount.id);
      toast.push("success", "کد تخفیف حذف شد.");
      await load();
    } catch (cause) {
      toast.push("error", cause instanceof Error ? cause.message : "حذف ناموفق بود.");
    }
  };

  return (
    <>
      <SectionHeader eyebrow="فروش / تخفیف‌ها" title="کدهای تخفیف" />

      <form className="admin-form admin-inline-form" onSubmit={submit}>
        <h3>کد تخفیف جدید</h3>
        <div className="admin-form-grid">
          <label>
            کد *
            <input dir="ltr" value={form.code} placeholder="SUMMER1404" onChange={(event) => setForm({ ...form, code: event.target.value.toUpperCase() })} />
          </label>
          <label>
            نوع تخفیف *
            <select value={form.discount_type} onChange={(event) => setForm({ ...form, discount_type: event.target.value as "percentage" | "fixed" })}>
              <option value="percentage">درصدی</option>
              <option value="fixed">مبلغ ثابت (تومان)</option>
            </select>
          </label>
          <label>
            {form.discount_type === "percentage" ? "درصد تخفیف *" : "مبلغ تخفیف (تومان) *"}
            <input type="number" inputMode="decimal" min="0" value={form.value} onChange={(event) => setForm({ ...form, value: event.target.value })} />
          </label>
          <label>
            حداقل مبلغ سفارش (تومان)
            <input type="number" inputMode="decimal" min="0" value={form.minimum_order_value} onChange={(event) => setForm({ ...form, minimum_order_value: event.target.value })} />
          </label>
          <label>
            تاریخ انقضا
            <input type="date" value={form.expires_at} onChange={(event) => setForm({ ...form, expires_at: event.target.value })} />
          </label>
          <label>
            سقف کل استفاده
            <input type="number" inputMode="numeric" min="1" value={form.usage_limit} onChange={(event) => setForm({ ...form, usage_limit: event.target.value })} />
          </label>
          <label>
            سقف برای هر مشتری
            <input type="number" inputMode="numeric" min="1" value={form.per_customer_limit} onChange={(event) => setForm({ ...form, per_customer_limit: event.target.value })} />
          </label>
        </div>
        <button className="admin-secondary-button" type="submit" disabled={isSaving}>
          {isSaving ? "در حال ذخیره…" : "افزودن کد تخفیف"}
        </button>
      </form>

      {error ? (
        <ErrorState message={error} onRetry={() => void load()} />
      ) : !discounts ? (
        <LoadingState />
      ) : discounts.length === 0 ? (
        <EmptyState title="هنوز کد تخفیفی ثبت نشده است." hint="با فرم بالا نخستین کد تخفیف را بسازید." />
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>کد</th>
                <th>نوع</th>
                <th>مقدار</th>
                <th>استفاده</th>
                <th>انقضا</th>
                <th>وضعیت</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {discounts.map((discount) => (
                <tr key={discount.id}>
                  <td><strong dir="ltr">{discount.code}</strong></td>
                  <td>{discountTypeLabels[discount.discount_type] ?? discount.discount_type}</td>
                  <td>{formatDiscountValue(discount.discount_type, discount.value)}</td>
                  <td>
                    {toFaDigits(discount.usage_count)}
                    {discount.usage_limit ? ` از ${toFaDigits(discount.usage_limit)}` : ""}
                  </td>
                  <td>{formatDateFa(discount.expires_at)}</td>
                  <td><StatusPill value={discount.active ? "active" : "suspended"} label={discount.active ? "فعال" : "غیرفعال"} /></td>
                  <td>
                    <span className="admin-row-actions">
                      <button className="admin-text-button" type="button" onClick={() => void toggleActive(discount)}>
                        {discount.active ? "غیرفعال کردن" : "فعال کردن"}
                      </button>
                      <ConfirmButton
                        label="حذف"
                        confirmLabel="بله، حذف شود"
                        message={`کد «${discount.code}» حذف شود؟`}
                        onConfirm={() => void remove(discount)}
                      />
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
