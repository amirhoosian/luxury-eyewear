"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { ErrorState, LoadingState, SectionHeader, StatusPill, useAdminSession, useAdminToast } from "@/components/admin/ui";
import BrandVideoSettings from "@/components/admin/BrandVideoSettings";
import { listPaymentMethods, saveStoreSettings, getStoreSettings } from "@/services/admin";
import type { AdminPaymentMethod } from "@/types/admin";

const settingFields: { key: string; label: string; placeholder?: string }[] = [
  { key: "store_contact_email", label: "ایمیل پشتیبانی", placeholder: "hello@nava-eyewear.ir" },
  { key: "store_contact_phone", label: "شماره تماس فروشگاه", placeholder: "۰۲۱ ۸۸۸۸ ۱۴۰۳" },
  { key: "store_address", label: "نشانی فروشگاه", placeholder: "تهران، خیابان …" },
  { key: "store_support_hours", label: "ساعات پاسخگویی", placeholder: "شنبه تا پنجشنبه، ۹ تا ۱۸" },
];

type DiagnosticCheck = { key: string; label: string; status: "ok" | "warning" | "error"; detail: string };
type DiagnosticReport = { backend: string; checks: DiagnosticCheck[] };

async function fetchDiagnostics(): Promise<DiagnosticReport> {
  const response = await fetch("/api/admin/diagnostics", { cache: "no-store" });
  const payload = await response.json().catch(() => null);
  if (!response.ok) throw new Error(payload?.message ?? "خواندن اطلاعات تشخیصی ناموفق بود.");
  return payload as DiagnosticReport;
}

/** تنظیمات فروشگاه: روش‌های پرداخت (نمایش) و اطلاعات تماس (مالک). */
export default function AdminSettingsPage() {
  const toast = useAdminToast();
  const session = useAdminSession();
  const isOwner = session.role === "owner";
  const [methods, setMethods] = useState<AdminPaymentMethod[] | null>(null);
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [diagnostics, setDiagnostics] = useState<DiagnosticReport | null>(null);
  const [diagLoading, setDiagLoading] = useState(true);
  const [diagError, setDiagError] = useState<string | null>(null);

  const loadDiagnostics = useCallback(async () => {
    setDiagLoading(true);
    setDiagError(null);
    try {
      setDiagnostics(await fetchDiagnostics());
    } catch (cause) {
      setDiagError(cause instanceof Error ? cause.message : "خواندن اطلاعات تشخیصی ناموفق بود.");
    } finally {
      setDiagLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setDiagLoading(true);
      try {
        const report = await fetchDiagnostics();
        if (!cancelled) setDiagnostics(report);
      } catch (cause) {
        if (!cancelled) setDiagError(cause instanceof Error ? cause.message : "خواندن اطلاعات تشخیصی ناموفق بود.");
      } finally {
        if (!cancelled) setDiagLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const load = useCallback(async () => {
    try {
      const paymentResult = await listPaymentMethods();
      setMethods(paymentResult.methods);
      if (isOwner) {
        const settingsResult = await getStoreSettings();
        const values: Record<string, string> = {};
        for (const row of settingsResult.settings) {
          values[row.key] = typeof row.value === "string" ? row.value : JSON.stringify(row.value);
        }
        setSettings(values);
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "خواندن تنظیمات ناموفق بود.");
    }
  }, [isOwner]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- بارگذاری اولیهٔ داده‌ها پس از نصب
    void load();
  }, [load]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setIsSaving(true);
    try {
      await saveStoreSettings(settings);
      toast.push("success", "تنظیمات ذخیره شد.");
    } catch (cause) {
      toast.push("error", cause instanceof Error ? cause.message : "ذخیرهٔ تنظیمات ناموفق بود.");
    } finally {
      setIsSaving(false);
    }
  };

  if (error) {
    return (
      <>
        <SectionHeader eyebrow="پیکربندی" title="تنظیمات فروشگاه" />
        <ErrorState message={error} onRetry={() => void load()} />
      </>
    );
  }

  return (
    <>
      <SectionHeader eyebrow="پیکربندی" title="تنظیمات فروشگاه" />

      <section className="admin-form admin-diagnostics">
        <div className="admin-panel-heading">
          <div>
            <span className="admin-eyebrow">تشخیص</span>
            <h3>سلامت اتصال و پیکربندی</h3>
          </div>
          <button className="admin-text-button" type="button" onClick={() => void loadDiagnostics()}>
            بررسی دوباره
          </button>
        </div>
        {diagLoading ? (
          <LoadingState label="در حال بررسی اتصال و تنظیمات…" />
        ) : diagError ? (
          <p className="form-error" role="alert">{diagError}</p>
        ) : (
          <ul className="admin-action-list">
            {diagnostics?.checks.map((check) => (
              <li key={check.key}>
                <span>
                  <strong>{check.label}</strong>
                  <small>{check.detail}</small>
                </span>
                <StatusPill
                  value={check.status === "ok" ? "active" : check.status === "warning" ? "pending_payment" : "failed"}
                  label={check.status === "ok" ? "سالم" : check.status === "warning" ? "هشدار" : "خطا"}
                />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="admin-form">
        <h3>روش‌های پرداخت</h3>
        {!methods ? (
          <LoadingState label="در حال خواندن روش‌های پرداخت…" />
        ) : (
          <ul className="admin-action-list">
            {methods.map((method) => (
              <li key={method.id}>
                <span>
                  <strong>{method.name_fa}</strong>
                  {method.payment_type === "manual_bank_transfer" && <small> — کارت‌به‌کارت دستی</small>}
                </span>
                <StatusPill value={method.active ? "active" : "suspended"} label={method.active ? "فعال" : "غیرفعال"} />
              </li>
            ))}
          </ul>
        )}
        <p className="admin-muted-note">
          اطلاعات حساب بانکی (شماره کارت و نام صاحب حساب) در سرور با متغیرهای محیطی مدیریت می‌شود و برای امنیت در پنل نمایش داده یا تغییر داده نمی‌شود.
          برای تغییر آن‌ها با پشتیبانی فنی تماس بگیرید.
        </p>
      </section>

      {isOwner ? (
        <>
          <form className="admin-form" onSubmit={submit}>
            <h3>اطلاعات عمومی فروشگاه</h3>
            <div className="admin-form-grid">
              {settingFields.map((field) => (
                <label key={field.key} className={field.key === "store_address" ? "admin-form-wide" : undefined}>
                  {field.label}
                  <input
                    value={settings[field.key] ?? ""}
                    placeholder={field.placeholder}
                    onChange={(event) => setSettings((current) => ({ ...current, [field.key]: event.target.value }))}
                  />
                </label>
              ))}
            </div>
            <button className="admin-primary-button" type="submit" disabled={isSaving}>
              {isSaving ? "در حال ذخیره…" : "ذخیرهٔ تنظیمات"}
            </button>
            <p className="admin-muted-note">
              این اطلاعات در بک‌اند ذخیره می‌شود و پایهٔ نمایش اطلاعات تماس فروشگاه در صفحات آینده است.
            </p>
          </form>
          <BrandVideoSettings />
        </>
      ) : (
        <p className="admin-muted-note">تنظیمات عمومی فروشگاه فقط برای مالک قابل ویرایش است.</p>
      )}
    </>
  );
}
