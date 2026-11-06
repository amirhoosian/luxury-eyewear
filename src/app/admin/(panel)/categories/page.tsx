"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { ConfirmButton, EmptyState, ErrorState, LoadingState, SectionHeader, StatusPill, useAdminToast } from "@/components/admin/ui";
import { productStatusLabels, toFaDigits } from "@/lib/admin/labels";
import { createTaxonomy, deleteTaxonomy, getTaxonomies, updateTaxonomy } from "@/services/admin";
import type { AdminTaxonomy } from "@/types/admin";

/** مدیریت دسته‌بندی‌ها و برندها — حذف مورد دارای محصول مسدود است. */
export default function AdminTaxonomiesPage() {
  const toast = useAdminToast();
  const [data, setData] = useState<{ categories: AdminTaxonomy[]; brands: AdminTaxonomy[] } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [newCategory, setNewCategory] = useState({ name_fa: "", name_en: "" });
  const [newBrand, setNewBrand] = useState({ name_fa: "", name_en: "" });

  const load = useCallback(async () => {
    try {
      setData(await getTaxonomies());
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "خواندن دسته‌بندی‌ها و برندها ناموفق بود.");
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- بارگذاری اولیهٔ داده‌ها پس از نصب
    void load();
  }, [load]);

  const create = async (kind: "category" | "brand", form: { name_fa: string; name_en: string }, reset: () => void) => {
    if (!form.name_fa.trim()) {
      toast.push("error", "نام فارسی الزامی است.");
      return;
    }
    setIsSubmitting(true);
    try {
      await createTaxonomy({ kind, name_fa: form.name_fa.trim(), name_en: form.name_en.trim() || null, status: "published" });
      toast.push("success", kind === "category" ? "دسته‌بندی ساخته شد." : "برند ساخته شد.");
      reset();
      await load();
    } catch (cause) {
      toast.push("error", cause instanceof Error ? cause.message : "ایجاد ناموفق بود.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const rename = async (kind: "category" | "brand", item: AdminTaxonomy) => {
    const name = window.prompt("نام فارسی جدید:", item.name_fa);
    if (!name?.trim() || name.trim() === item.name_fa) return;
    try {
      await updateTaxonomy(item.id, { kind, name_fa: name.trim(), name_en: item.name_en });
      toast.push("success", "نام به‌روزرسانی شد.");
      await load();
    } catch (cause) {
      toast.push("error", cause instanceof Error ? cause.message : "به‌روزرسانی ناموفق بود.");
    }
  };

  const toggleStatus = async (kind: "category" | "brand", item: AdminTaxonomy) => {
    try {
      await updateTaxonomy(item.id, { kind, name_fa: item.name_fa, name_en: item.name_en, status: item.status === "published" ? "draft" : "published" });
      await load();
    } catch (cause) {
      toast.push("error", cause instanceof Error ? cause.message : "تغییر وضعیت ناموفق بود.");
    }
  };

  const remove = async (kind: "category" | "brand", item: AdminTaxonomy) => {
    try {
      await deleteTaxonomy(item.id, kind);
      toast.push("success", "حذف انجام شد.");
      await load();
    } catch (cause) {
      toast.push("error", cause instanceof Error ? cause.message : "حذف ناموفق بود.");
    }
  };

  const renderList = (kind: "category" | "brand", items: AdminTaxonomy[]) => (
    <section className="admin-panel">
      <div className="admin-panel-heading">
        <div>
          <span className="admin-eyebrow">{kind === "category" ? "ساختار فروشگاه" : "برندها"}</span>
          <h3>{kind === "category" ? "دسته‌بندی‌ها" : "برندها"}</h3>
        </div>
        <span>{toFaDigits(items.length)} مورد</span>
      </div>
      {items.length === 0 ? (
        <EmptyState title="موردی ثبت نشده است." hint="با فرم زیر نخستین مورد را بسازید." />
      ) : (
        <ul className="admin-taxonomy-list">
          {items.map((item) => (
            <li key={item.id}>
              <span className="admin-taxonomy-name">
                <strong>{item.name_fa}</strong>
                {item.name_en && <small dir="ltr">{item.name_en}</small>}
              </span>
              <span className="admin-taxonomy-meta">
                <small>{toFaDigits(item.productCount)} محصول منتشرشده</small>
                <StatusPill value={item.status} label={productStatusLabels[item.status] ?? item.status} />
              </span>
              <span className="admin-row-actions">
                <button className="admin-text-button" type="button" onClick={() => void rename(kind, item)}>ویرایش نام</button>
                <button className="admin-text-button" type="button" onClick={() => void toggleStatus(kind, item)}>
                  {item.status === "published" ? "پنهان کردن" : "انتشار"}
                </button>
                <ConfirmButton
                  label="حذف"
                  confirmLabel="بله، حذف شود"
                  message={`«${item.name_fa}» حذف شود؟`}
                  onConfirm={() => void remove(kind, item)}
                />
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );

  const createForm = (kind: "category" | "brand", form: { name_fa: string; name_en: string }, setForm: (value: { name_fa: string; name_en: string }) => void) => {
    const submit = (event: FormEvent) => {
      event.preventDefault();
      void create(kind, form, () => setForm({ name_fa: "", name_en: "" }));
    };
    return (
      <form className="admin-form admin-inline-form" onSubmit={submit}>
        <h3>{kind === "category" ? "دسته‌بندی جدید" : "برند جدید"}</h3>
        <div className="admin-form-grid">
          <label>
            نام فارسی *
            <input value={form.name_fa} onChange={(event) => setForm({ ...form, name_fa: event.target.value })} />
          </label>
          <label>
            نام انگلیسی
            <input dir="ltr" value={form.name_en} onChange={(event) => setForm({ ...form, name_en: event.target.value })} />
          </label>
        </div>
        <button className="admin-secondary-button" type="submit" disabled={isSubmitting}>
          {isSubmitting ? "در حال ذخیره…" : "افزودن"}
        </button>
      </form>
    );
  };

  if (error) {
    return (
      <>
        <SectionHeader eyebrow="ساختار فروشگاه" title="دسته‌بندی و برند" />
        <ErrorState message={error} onRetry={() => void load()} />
      </>
    );
  }
  if (!data) {
    return (
      <>
        <SectionHeader eyebrow="ساختار فروشگاه" title="دسته‌بندی و برند" />
        <LoadingState />
      </>
    );
  }

  return (
    <>
      <SectionHeader eyebrow="ساختار فروشگاه" title="دسته‌بندی و برند" />
      <div className="admin-two-col">
        {renderList("category", data.categories)}
        {renderList("brand", data.brands)}
      </div>
      <div className="admin-two-col">
        {createForm("category", newCategory, setNewCategory)}
        {createForm("brand", newBrand, setNewBrand)}
      </div>
    </>
  );
}
