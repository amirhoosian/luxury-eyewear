"use client";

import { useMemo, useState, type FormEvent } from "react";
import type { ShippingMethod, ShippingZone } from "@/lib/shipping/types";
import type { ShippingMethodPayload } from "@/services/admin";

type ShippingMethodFormProps = {
  zones: ShippingZone[];
  initial?: ShippingMethod | null;
  defaultZoneId?: number;
  submitLabel: string;
  onSubmit: (payload: ShippingMethodPayload) => Promise<void>;
  onCancel?: () => void;
};

type FormState = {
  zone_id: string;
  method_id: string;
  name_fa: string;
  description: string;
  cost: string;
  free_shipping_threshold: string;
  estimated_days: string;
  regions: string;
  sort_order: string;
  active: boolean;
  default: boolean;
};

const METHOD_TYPES = [
  { value: "flat_rate", label: "نرخ ثابت (Flat rate)" },
  { value: "free_shipping", label: "ارسال رایگان (Free shipping)" },
  { value: "local_pickup", label: "تحویل حضوری (Local pickup)" },
];

function initialState(
  zones: ShippingZone[],
  initial?: ShippingMethod | null,
  defaultZoneId?: number,
): FormState {
  if (initial) {
    return {
      zone_id: String(initial.zone_id),
      method_id: initial.method_id,
      name_fa: initial.name_fa,
      description: initial.description ?? "",
      cost: initial.cost ?? "",
      free_shipping_threshold: initial.free_shipping_threshold ?? "",
      estimated_days: initial.estimated_days ?? "",
      regions: initial.regions.join("، "),
      sort_order: String(initial.sort_order),
      active: initial.active,
      default: initial.is_default,
    };
  }
  return {
    zone_id: String(defaultZoneId ?? zones[0]?.id ?? 0),
    method_id: "flat_rate",
    name_fa: "",
    description: "",
    cost: "",
    free_shipping_threshold: "",
    estimated_days: "",
    regions: "",
    sort_order: "0",
    active: true,
    default: false,
  };
}

function parseRegions(value: string): string[] {
  return value
    .split(/[,،|\n]/)
    .map((item) => item.trim())
    .filter(Boolean);
}

export default function ShippingMethodForm({
  zones,
  initial,
  defaultZoneId,
  submitLabel,
  onSubmit,
  onCancel,
}: ShippingMethodFormProps) {
  const [form, setForm] = useState<FormState>(() => initialState(zones, initial, defaultZoneId));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const preview = useMemo(() => {
    const cost = form.cost.trim();
    if (!cost) return "هزینه پس از هماهنگی";
    const value = Number(cost);
    if (!Number.isFinite(value)) return "هزینه نامعتبر";
    if (value === 0) return "رایگان";
    return `${value.toLocaleString("fa-IR")} تومان`;
  }, [form.cost]);

  const update = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => {
      if (!current[key as string]) return current;
      const next = { ...current };
      delete next[key as string];
      return next;
    });
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (!form.name_fa.trim()) nextErrors.name_fa = "نام فارسی روش ارسال الزامی است.";
    if (form.cost.trim()) {
      const cost = Number(form.cost);
      if (!Number.isFinite(cost) || cost < 0) nextErrors.cost = "هزینهٔ ارسال باید عددی نامنفی باشد.";
    }
    if (form.free_shipping_threshold.trim()) {
      const threshold = Number(form.free_shipping_threshold);
      if (!Number.isFinite(threshold) || threshold < 0) {
        nextErrors.free_shipping_threshold = "آستانهٔ ارسال رایگان باید عددی نامنفی باشد.";
      }
    }
    if (form.sort_order.trim()) {
      const sort = Number(form.sort_order);
      if (!Number.isFinite(sort) || sort < 0) nextErrors.sort_order = "ترتیب نمایش باید عددی نامنفی باشد.";
    }
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setBusy(true);
    try {
      await onSubmit({
        zone_id: Number(form.zone_id),
        method_id: form.method_id,
        name_fa: form.name_fa.trim(),
        name_en: initial?.name_en ?? form.name_fa.trim(),
        description: form.description.trim() || null,
        cost: form.cost.trim(),
        free_shipping_threshold: form.free_shipping_threshold.trim() || null,
        estimated_days: form.estimated_days.trim() || null,
        active: form.active,
        default: form.default,
        sort_order: Number(form.sort_order) || 0,
        regions: parseRegions(form.regions),
      });
      if (!initial) setForm(initialState(zones, null, defaultZoneId));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="admin-form admin-inline-form shipping-method-form" onSubmit={submit} noValidate>
      <h3>{initial ? `ویرایش «${initial.name_fa}»` : "روش ارسال جدید"}</h3>

      <div className="admin-form-grid">
        <label>
          منطقهٔ ارسال
          <select
            value={form.zone_id}
            onChange={(event) => update("zone_id", event.target.value)}
            disabled={Boolean(initial)}
          >
            {zones.map((zone) => (
              <option key={zone.id} value={zone.id}>
                {zone.id === 0 ? "سایر مناطق (پیش‌فرض)" : zone.name}
              </option>
            ))}
          </select>
        </label>

        <label>
          نوع روش
          <select
            value={form.method_id}
            onChange={(event) => update("method_id", event.target.value)}
            disabled={Boolean(initial)}
          >
            {METHOD_TYPES.map((type) => (
              <option key={type.value} value={type.value}>
                {type.label}
              </option>
            ))}
          </select>
        </label>

        <label>
          نام فارسی *
          <input
            value={form.name_fa}
            onChange={(event) => update("name_fa", event.target.value)}
            placeholder="مثلاً ارسال با پست پیشتاز"
            aria-invalid={errors.name_fa ? true : undefined}
          />
          {errors.name_fa && <span className="field-error">{errors.name_fa}</span>}
        </label>

        <label>
          هزینهٔ ارسال (تومان)
          <input
            type="number"
            inputMode="numeric"
            min="0"
            value={form.cost}
            onChange={(event) => update("cost", event.target.value)}
            placeholder="خالی = پس از هماهنگی"
            aria-invalid={errors.cost ? true : undefined}
          />
          {errors.cost && <span className="field-error">{errors.cost}</span>}
        </label>

        <label>
          ارسال رایگان از مبلغ (تومان)
          <input
            type="number"
            inputMode="numeric"
            min="0"
            value={form.free_shipping_threshold}
            onChange={(event) => update("free_shipping_threshold", event.target.value)}
            placeholder="اختیاری"
            aria-invalid={errors.free_shipping_threshold ? true : undefined}
          />
          {errors.free_shipping_threshold && (
            <span className="field-error">{errors.free_shipping_threshold}</span>
          )}
        </label>

        <label>
          زمان تقریبی تحویل
          <input
            value={form.estimated_days}
            onChange={(event) => update("estimated_days", event.target.value)}
            placeholder="مثلاً ۲ تا ۳ روز کاری"
          />
        </label>

        <label className="admin-form-wide">
          توضیح نمایشی در تسویه‌حساب
          <textarea
            rows={2}
            value={form.description}
            onChange={(event) => update("description", event.target.value)}
            placeholder="این توضیح زیر نام روش ارسال به مشتری نمایش داده می‌شود."
          />
        </label>

        <label className="admin-form-wide">
          شهرها یا کدهای پستی تحت پوشش
          <input
            value={form.regions}
            onChange={(event) => update("regions", event.target.value)}
            placeholder="تهران، کرج، ۱۰۰۰……"
          />
          <span className="field-hint">
            با کاما یا | جدا کنید. خالی بگذارید تا روش در همهٔ مناطق منطقهٔ ارسال فعال باشد.
          </span>
        </label>

        <label>
          ترتیب نمایش
          <input
            type="number"
            inputMode="numeric"
            min="0"
            value={form.sort_order}
            onChange={(event) => update("sort_order", event.target.value)}
            aria-invalid={errors.sort_order ? true : undefined}
          />
          {errors.sort_order && <span className="field-error">{errors.sort_order}</span>}
        </label>

        <div className="shipping-form-checks">
          <label className="shipping-check">
            <input
              type="checkbox"
              checked={form.active}
              onChange={(event) => update("active", event.target.checked)}
            />
            فعال
          </label>
          <label className="shipping-check">
            <input
              type="checkbox"
              checked={form.default}
              onChange={(event) => update("default", event.target.checked)}
            />
            روش پیش‌فرض
          </label>
        </div>
      </div>

      <div className="shipping-preview" aria-label="پیش‌نمایش روش ارسال">
        <span className="shipping-preview-radio" aria-hidden="true" />
        <span className="shipping-preview-copy">
          <strong>{form.name_fa.trim() || "روش ارسال جدید"}</strong>
          {form.description.trim() && <small>{form.description.trim()}</small>}
          {form.estimated_days.trim() && <em>{form.estimated_days.trim()}</em>}
        </span>
        <span className="shipping-preview-price">{preview}</span>
        {!form.active && <span className="shipping-preview-off">غیرفعال</span>}
      </div>

      <div className="shipping-form-actions">
        <button className="admin-primary-button" type="submit" disabled={busy}>
          {busy ? "در حال ذخیره…" : submitLabel}
        </button>
        {onCancel && (
          <button className="admin-secondary-button" type="button" onClick={onCancel} disabled={busy}>
            انصراف
          </button>
        )}
      </div>
    </form>
  );
}