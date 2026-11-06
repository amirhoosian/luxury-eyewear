"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { ConfirmButton, EmptyState, ErrorState, LoadingState, SectionHeader, StatusPill, useAdminToast } from "@/components/admin/ui";
import { formatDateFa, toFaDigits, userStatusLabels } from "@/lib/admin/labels";
import { createManager, listManagers, setManagerStatus } from "@/services/admin";
import type { AdminManager } from "@/types/admin";

/** مدیریت مدیران فروشگاه — فقط مالک؛ نقش هر مدیر فقط «مدیر فروشگاه» است. */
export default function AdminManagersPage() {
  const toast = useAdminToast();
  const [managers, setManagers] = useState<AdminManager[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [form, setForm] = useState({ first_name: "", last_name: "", email: "", password: "" });

  const load = useCallback(async () => {
    try {
      const result = await listManagers();
      setManagers(result.managers);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "خواندن مدیران ناموفق بود.");
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- بارگذاری اولیهٔ داده‌ها پس از نصب
    void load();
  }, [load]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      toast.push("error", "ایمیل معتبر نیست.");
      return;
    }
    if (form.password.length < 12 || !/[A-Za-z]/.test(form.password) || !/[0-9]/.test(form.password)) {
      toast.push("error", "رمز عبور باید دست‌کم ۱۲ نویسه و شامل حرف و عدد باشد.");
      return;
    }
    setIsSaving(true);
    try {
      await createManager({
        email: form.email.trim(),
        password: form.password,
        first_name: form.first_name.trim() || undefined,
        last_name: form.last_name.trim() || undefined,
      });
      toast.push("success", "حساب مدیر ساخته شد.");
      setForm({ first_name: "", last_name: "", email: "", password: "" });
      await load();
    } catch (cause) {
      toast.push("error", cause instanceof Error ? cause.message : "ساخت حساب مدیر ناموفق بود.");
    } finally {
      setIsSaving(false);
    }
  };

  const toggleStatus = async (manager: AdminManager) => {
    const next = manager.status === "active" ? "suspended" : "active";
    try {
      await setManagerStatus(manager.id, next);
      toast.push("success", next === "active" ? "حساب مدیر فعال شد." : "دسترسی حساب مدیر موقتاً قطع شد.");
      await load();
    } catch (cause) {
      toast.push("error", cause instanceof Error ? cause.message : "تغییر وضعیت ناموفق بود.");
    }
  };

  return (
    <>
      <SectionHeader eyebrow="مالک فروشگاه" title="مدیران فروشگاه" />

      <form className="admin-form admin-inline-form" onSubmit={submit}>
        <h3>افزودن مدیر جدید</h3>
        <p className="admin-muted-note">
          مدیر فروشگاه به بخش‌های عملیاتی (محصولات، سفارش‌ها، دیدگاه‌ها و تخفیف‌ها) دسترسی دارد؛ مدیریت مدیران و تنظیمات حساس فقط با حساب مالک ممکن است.
        </p>
        <div className="admin-form-grid">
          <label>
            نام
            <input value={form.first_name} onChange={(event) => setForm({ ...form, first_name: event.target.value })} />
          </label>
          <label>
            نام خانوادگی
            <input value={form.last_name} onChange={(event) => setForm({ ...form, last_name: event.target.value })} />
          </label>
          <label>
            ایمیل *
            <input dir="ltr" type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} />
          </label>
          <label>
            رمز عبور اولیه *
            <input dir="ltr" type="text" value={form.password} placeholder="دست‌کم ۱۲ نویسه، حرف و عدد" onChange={(event) => setForm({ ...form, password: event.target.value })} />
          </label>
        </div>
        <button className="admin-secondary-button" type="submit" disabled={isSaving}>
          {isSaving ? "در حال ذخیره…" : "ایجاد حساب مدیر"}
        </button>
      </form>

      {error ? (
        <ErrorState message={error} onRetry={() => void load()} />
      ) : !managers ? (
        <LoadingState />
      ) : managers.length === 0 ? (
        <EmptyState title="هنوز مدیری اضافه نشده است." hint="با فرم بالا حساب مدیر فروشگاه بسازید." />
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>مدیر</th>
                <th>ایمیل</th>
                <th>وضعیت</th>
                <th>تاریخ ایجاد</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {managers.map((manager) => (
                <tr key={manager.id}>
                  <td>
                    <span className="admin-product-name">
                      <strong>{[manager.first_name, manager.last_name].filter(Boolean).join(" ") || "بدون نام"}</strong>
                      <small>نقش: مدیر فروشگاه</small>
                    </span>
                  </td>
                  <td dir="ltr">{manager.email}</td>
                  <td><StatusPill value={manager.status} label={userStatusLabels[manager.status] ?? manager.status} /></td>
                  <td>{formatDateFa(manager.date_created)}</td>
                  <td>
                    <span className="admin-row-actions">
                      <ConfirmButton
                        label={manager.status === "active" ? "غیرفعال کردن دسترسی" : "فعال‌سازی دسترسی"}
                        confirmLabel="بله، ثبت شود"
                        message={
                          manager.status === "active"
                            ? `دسترسی ${manager.email} موقتاً قطع شود؟`
                            : `دسترسی ${manager.email} دوباره فعال شود؟`
                        }
                        onConfirm={() => void toggleStatus(manager)}
                        danger={manager.status === "active"}
                      />
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="admin-muted-note">{toFaDigits(managers?.length ?? 0)} حساب مدیر تعریف شده است.</p>
    </>
  );
}
