"use client";

import { useCallback, useEffect, useState } from "react";
import {
  CheckCircle,
  LinkSimple,
  Plugs,
  ShieldCheck,
  TelegramLogo,
} from "@phosphor-icons/react";
import { EmptyState, ErrorState, LoadingState, SectionHeader, useAdminToast } from "@/components/admin/ui";
import {
  getTelegramSettings,
  saveTelegramToken,
  testTelegram,
  toggleTelegram,
} from "@/services/admin";
import type { TelegramSettings, TelegramTestResult } from "@/types/admin";

export default function AdminTelegramPage() {
  const toast = useAdminToast();
  const [settings, setSettings] = useState<TelegramSettings | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [token, setToken] = useState("");
  const [busy, setBusy] = useState(false);
  const [testResult, setTestResult] = useState<TelegramTestResult | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      setSettings(await getTelegramSettings());
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "خواندن تنظیمات ناموفق بود.");
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  const save = async () => {
    if (!token.trim()) {
      toast.push("error", "توکن ربات را وارد کنید.");
      return;
    }
    setBusy(true);
    try {
      const updated = await saveTelegramToken(token.trim());
      setSettings(updated);
      setToken("");
      setTestResult(null);
      toast.push("success", "توکن به‌صورت امن ذخیره شد.");
    } catch (cause) {
      toast.push("error", cause instanceof Error ? cause.message : "ذخیرهٔ توکن ناموفق بود.");
    } finally {
      setBusy(false);
    }
  };

  const toggle = async () => {
    if (!settings) return;
    setBusy(true);
    try {
      setSettings(await toggleTelegram(!settings.enabled));
      toast.push("success", settings.enabled ? "ربات غیرفعال شد." : "ربات فعال شد.");
    } catch (cause) {
      toast.push("error", cause instanceof Error ? cause.message : "تغییر وضعیت ناموفق بود.");
    } finally {
      setBusy(false);
    }
  };

  const test = async () => {
    setBusy(true);
    setTestResult(null);
    try {
      const result = await testTelegram();
      setTestResult(result);
      if (result.ok) toast.push("success", "اتصال به ربات تلگرام برقرار است.");
      else toast.push("error", result.message ?? "اتصال ناموفق بود.");
    } catch (cause) {
      toast.push("error", cause instanceof Error ? cause.message : "آزمایش اتصال ناموفق بود.");
    } finally {
      setBusy(false);
    }
  };

  if (error) return <ErrorState message={error} onRetry={() => void load()} />;
  if (!settings) return <LoadingState label="در حال خواندن تنظیمات…" />;

  return (
    <div className="admin-telegram">
      <SectionHeader eyebrow="یکپارچه‌سازی / ONYX SHOP" title="ربات تلگرام" />

      <div className="admin-settings-grid">
        <div className="admin-settings-card">
          <div className="admin-settings-head">
            <span className="admin-settings-icon" aria-hidden="true"><TelegramLogo size={20} /></span>
            <div>
              <h3>وضعیت اتصال</h3>
              <p>برای اطلاع‌رسانی سفارش‌ها، پیام‌ها و هشدارهای مهم فروشگاه.</p>
            </div>
            <span className={`status-pill ${settings.configured ? "status-active" : "status-muted"}`}>
              {settings.configured ? "پیکربندی‌شده" : "پیکربندی‌نشده"}
            </span>
          </div>

          {!settings.configured && (
            <div className="admin-notice is-muted">
              <ShieldCheck size={18} aria-hidden="true" />
              <p>توکن ربات هنوز تنظیم نشده است. تا زمان تنظیم توکن، هیچ درخواستی به تلگرام ارسال نمی‌شود.</p>
            </div>
          )}

          <div className="admin-form">
            <label className="admin-form-wide">
              توکن ربات (Bot Token)
              <span className="admin-token-field">
                <input
                  type="password"
                  dir="ltr"
                  autoComplete="off"
                  value={token}
                  onChange={(event) => setToken(event.target.value)}
                  placeholder="123456789:AA…"
                />
                <button type="button" className="admin-secondary-button" onClick={() => void save()} disabled={busy}>
                  {busy ? "در حال ذخیره…" : "ذخیرهٔ امن"}
                </button>
              </span>
              <small>توکن فقط سمت سرور ذخیره می‌شود و هرگز به مرورگر ارسال نمی‌شود.</small>
            </label>
          </div>

          <div className="admin-inline-actions">
            <button type="button" className="admin-secondary-button" onClick={() => void toggle()} disabled={busy}>
              <Plugs size={15} aria-hidden="true" /> {settings.enabled ? "غیرفعال‌سازی" : "فعال‌سازی"}
            </button>
            <button type="button" className="admin-secondary-button" onClick={() => void test()} disabled={busy || !settings.configured}>
              <LinkSimple size={15} aria-hidden="true" /> آزمایش اتصال
            </button>
          </div>

          {testResult && (
            <div className={`admin-notice ${testResult.ok ? "is-success" : "is-error"}`}>
              <CheckCircle size={18} aria-hidden="true" />
              <p>
                {testResult.ok
                  ? `اتصال برقرار است${testResult.bot?.username ? ` — @${testResult.bot.username}` : ""}.`
                  : testResult.message ?? "اتصال ناموفق بود."}
              </p>
            </div>
          )}
        </div>

        <div className="admin-settings-card">
          <h3>امکانات آینده</h3>
          <p className="admin-muted-note">
            پس از تنظیم ربات، این رویدادها قابل اتصال خواهند بود. تلگرام هیچ وابستگی به فروشگاه ایجاد نمی‌کند.
          </p>
          <ul className="admin-feature-list">
            <li><span>سفارش جدید</span><small>اطلاع‌رسانی به مدیر فروشگاه</small></li>
            <li><span>پیام جدید مشتری</span><small>هشدار در صندوق پشتیبانی</small></li>
            <li><span>هشدارهای مهم</span><small>موجودی بحرانی و خطاهای فروشگاه</small></li>
          </ul>
          {!settings.configured && (
            <EmptyState title="ربات هنوز متصل نیست." hint="پس از ذخیرهٔ توکن و فعال‌سازی، می‌توانید اتصال را آزمایش کنید." />
          )}
        </div>
      </div>
    </div>
  );
}