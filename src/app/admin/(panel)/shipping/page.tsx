"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { ConfirmButton, EmptyState, ErrorState, LoadingState, SectionHeader, StatusPill, useAdminToast } from "@/components/admin/ui";
import { formatToman, toFaDigits } from "@/lib/admin/labels";
import { createShippingMethod, deleteShippingMethod, listShippingMethods, updateShippingMethod } from "@/services/admin";
import type { AdminShippingMethod } from "@/types/admin";

/** مدیریت روش‌های ارسال: نام، هزینه، زمان تقریبی و فعال/غیرفعال. */
export default function AdminShippingPage() {
  const toast = useAdminToast();
  const [methods, setMethods] = useState<AdminShippingMethod[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [form, setForm] = useState({ code: "", name_fa: "", cost: "", estimated_days: "" });

  const load = useCallback(async () => {
    try {
      const result = await listShippingMethods();
      setMethods(result.methods);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "خواندن روش‌های ارسال ناموفق بود.");
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- بارگذاری اولیهٔ داده‌ها پس از نصب
    void load();
  }, [load]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!form.code.trim() || !form.name_fa.trim()) {
      toast.push("error", "کد و نام فارسی روش ارسال الزامی است.");
      return;
    }
    const cost = Number(form.cost);
    if (!Number.isFinite(cost) || cost < 0) {
      toast.push("error", "هزینهٔ ارسال باید عددی نامنفی باشد.");
      return;
    }
    setIsSaving(true);
    try {
      await createShippingMethod({
        code: form.code.trim(),
        name_fa: form.name_fa.trim(),
        cost,
        estimated_days: form.estimated_days || null,
        active: true,
      });
      toast.push("success", "روش ارسال اضافه شد.");
      setForm({ code: "", name_fa: "", cost: "", estimated_days: "" });
      await load();
    } catch (cause) {
      toast.push("error", cause instanceof Error ? cause.message : "افزودن روش ارسال ناموفق بود.");
    } finally {
      setIsSaving(false);
    }
  };

  const editCost = async (method: AdminShippingMethod) => {
    const value = window.prompt(`هزینهٔ جدید «${method.name_fa}» (تومان):`, String(Number(method.cost)));
    if (!value || !Number.isFinite(Number(value)) || Number(value) < 0) return;
    try {
      await updateShippingMethod(method.id, { cost: Number(value) });
      toast.push("success", "هزینهٔ ارسال به‌روزرسانی شد.");
      await load();
    } catch (cause) {
      toast.push("error", cause instanceof Error ? cause.message : "به‌روزرسانی ناموفق بود.");
    }
  };

  const toggleActive = async (method: AdminShippingMethod) => {
    try {
      await updateShippingMethod(method.id, { active: !method.active });
      await load();
    } catch (cause) {
      toast.push("error", cause instanceof Error ? cause.message : "تغییر وضعیت ناموفق بود.");
    }
  };

  const remove = async (method: AdminShippingMethod) => {
    try {
      await deleteShippingMethod(method.id);
      toast.push("success", "روش ارسال حذف شد.");
      await load();
    } catch (cause) {
      toast.push("error", cause instanceof Error ? cause.message : "حذف ناموفق بود. اگر سفارش‌هایی به این روش وصل‌اند، آن را فقط غیرفعال کنید.");
    }
  };

  return (
    <>
      <SectionHeader eyebrow="ارسال" title="روش‌های ارسال" />

      <form className="admin-form admin-inline-form" onSubmit={submit}>
        <h3>روش ارسال جدید</h3>
        <div className="admin-form-grid">
          <label>
            کد *
            <input dir="ltr" value={form.code} placeholder="express" onChange={(event) => setForm({ ...form, code: event.target.value })} />
          </label>
          <label>
            نام فارسی *
            <input value={form.name_fa} placeholder="پیک اختصاصی" onChange={(event) => setForm({ ...form, name_fa: event.target.value })} />
          </label>
          <label>
            هزینه (تومان) *
            <input type="number" inputMode="decimal" min="0" value={form.cost} onChange={(event) => setForm({ ...form, cost: event.target.value })} />
          </label>
          <label>
            زمان تقریبی (روز)
            <input type="number" inputMode="numeric" min="1" value={form.estimated_days} onChange={(event) => setForm({ ...form, estimated_days: event.target.value })} />
          </label>
        </div>
        <button className="admin-secondary-button" type="submit" disabled={isSaving}>
          {isSaving ? "در حال ذخیره…" : "افزودن روش ارسال"}
        </button>
      </form>

      {error ? (
        <ErrorState message={error} onRetry={() => void load()} />
      ) : !methods ? (
        <LoadingState />
      ) : methods.length === 0 ? (
        <EmptyState title="روش ارسالی ثبت نشده است." hint="بدون روش ارسال، مشتری نمی‌تواند نهایی‌سازی سفارش را کامل کند." />
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>روش</th>
                <th>کد</th>
                <th>هزینه</th>
                <th>زمان تقریبی</th>
                <th>وضعیت</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {methods.map((method) => (
                <tr key={method.id}>
                  <td><strong>{method.name_fa}</strong></td>
                  <td dir="ltr">{method.code}</td>
                  <td>{formatToman(method.cost)}</td>
                  <td>{method.estimated_days ? `${toFaDigits(method.estimated_days)} روز` : "—"}</td>
                  <td><StatusPill value={method.active ? "active" : "suspended"} label={method.active ? "فعال" : "غیرفعال"} /></td>
                  <td>
                    <span className="admin-row-actions">
                      <button className="admin-text-button" type="button" onClick={() => void editCost(method)}>تغییر هزینه</button>
                      <button className="admin-text-button" type="button" onClick={() => void toggleActive(method)}>
                        {method.active ? "غیرفعال کردن" : "فعال کردن"}
                      </button>
                      <ConfirmButton
                        label="حذف"
                        confirmLabel="بله، حذف شود"
                        message={`روش «${method.name_fa}» حذف شود؟`}
                        onConfirm={() => void remove(method)}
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
