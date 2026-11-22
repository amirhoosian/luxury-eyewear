"use client";

import { useCallback, useEffect, useState } from "react";
import {
  ConfirmButton,
  EmptyState,
  ErrorState,
  LoadingState,
  SectionHeader,
  StatusPill,
  useAdminToast,
} from "@/components/admin/ui";
import ShippingMethodForm from "@/components/admin/ShippingMethodForm";
import { formatToman, toFaDigits } from "@/lib/admin/labels";
import type { ShippingMethod, ShippingZone } from "@/lib/shipping/types";
import {
  createShippingMethod,
  deleteShippingMethod,
  listShippingMethods,
  seedDefaultShippingMethods,
  updateShippingMethod,
  type ShippingMethodPayload,
} from "@/services/admin";

const METHOD_TYPE_LABELS: Record<string, string> = {
  flat_rate: "نرخ ثابت",
  free_shipping: "ارسال رایگان",
  local_pickup: "تحویل حضوری",
};

function messageOf(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback;
}

function costLabel(cost: string): string {
  const raw = cost.trim();
  if (!raw) return "پس از هماهنگی";
  const value = Number(raw);
  if (!Number.isFinite(value)) return "نامعتبر";
  if (value === 0) return "رایگان";
  return formatToman(value);
}

/** مدیریت کامل روش‌های ارسال: افزودن، ویرایش، فعال/غیرفعال، پیش‌فرض و حذف امن. */
export default function AdminShippingPage() {
  const toast = useAdminToast();
  const [zones, setZones] = useState<ShippingZone[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<ShippingMethod | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [formZone, setFormZone] = useState(0);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [seeding, setSeeding] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await listShippingMethods();
      setZones(result.zones);
    } catch (cause) {
      setError(messageOf(cause, "خواندن روش‌های ارسال ناموفق بود."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial load after mount
    void load();
  }, [load]);

  const methods = zones.flatMap((zone) => zone.methods);
  const activeCount = methods.filter((method) => method.active).length;

  const openCreate = (zoneId?: number) => {
    setEditing(null);
    setFormZone(zoneId ?? zones[0]?.id ?? 0);
    setShowForm(true);
  };

  const handleCreate = async (payload: ShippingMethodPayload) => {
    await createShippingMethod(payload);
    toast.push("success", "روش ارسال اضافه شد.");
    setShowForm(false);
    await load();
  };

  const handleUpdate = async (payload: ShippingMethodPayload) => {
    if (!editing) return;
    await updateShippingMethod(editing.id, { ...payload, zone_id: editing.zone_id });
    toast.push("success", "روش ارسال به‌روزرسانی شد.");
    setEditing(null);
    await load();
  };

  const toggleActive = async (method: ShippingMethod) => {
    setBusyId(method.id);
    try {
      await updateShippingMethod(method.id, { zone_id: method.zone_id, active: !method.active });
      toast.push("success", method.active ? "روش ارسال غیرفعال شد." : "روش ارسال فعال شد.");
      await load();
    } catch (cause) {
      toast.push("error", messageOf(cause, "تغییر وضعیت ناموفق بود."));
    } finally {
      setBusyId(null);
    }
  };

  const makeDefault = async (method: ShippingMethod) => {
    setBusyId(method.id);
    try {
      await updateShippingMethod(method.id, { zone_id: method.zone_id, default: true });
      toast.push("success", "روش پیش‌فرض تغییر کرد.");
      await load();
    } catch (cause) {
      toast.push("error", messageOf(cause, "تغییر روش پیش‌فرض ناموفق بود."));
    } finally {
      setBusyId(null);
    }
  };

  const remove = async (method: ShippingMethod) => {
    setBusyId(method.id);
    try {
      await deleteShippingMethod(method.id, method.zone_id);
      toast.push("success", "روش ارسال حذف شد.");
      if (editing?.id === method.id) setEditing(null);
      await load();
    } catch (cause) {
      toast.push("error", messageOf(cause, "حذف ناموفق بود."));
    } finally {
      setBusyId(null);
    }
  };

  const seed = async () => {
    setSeeding(true);
    try {
      const result = await seedDefaultShippingMethods();
      if (result.skipped) {
        toast.push("success", "روش‌های ارسال از قبل وجود دارند؛ چیزی اضافه نشد.");
      } else {
        toast.push("success", `${toFaDigits(result.created)} روش پیش‌فرض (پست و پیک) اضافه شد.`);
      }
      await load();
    } catch (cause) {
      toast.push("error", messageOf(cause, "افزودن روش‌های پیش‌فرض ناموفق بود."));
    } finally {
      setSeeding(false);
    }
  };

  return (
    <>
      <SectionHeader
        eyebrow="ارسال"
        title="روش‌های ارسال"
        action="افزودن روش ارسال"
        onAction={() => openCreate()}
      />

      {loading && zones.length === 0 ? (
        <LoadingState label="در حال خواندن روش‌های ارسال…" />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void load()} />
      ) : (
        <>
          <div className="shipping-summary">
            <span><strong>{toFaDigits(methods.length)}</strong> روش ارسال</span>
            <span><strong>{toFaDigits(activeCount)}</strong> فعال</span>
            <span><strong>{toFaDigits(zones.length)}</strong> منطقه</span>
          </div>

          <section className="admin-panel shipping-defaults">
            <div>
              <span className="admin-eyebrow">تنظیمات سریع</span>
              <h3>روش‌های پیش‌فرض پست و پیک</h3>
              <p>
                اگر هنوز روش ارسالی ثبت نشده است، این دکمه دو روش «ارسال با پست» و «ارسال با پیک»
                را در منطقهٔ پیش‌فرض می‌سازد. هزینه و زمان تحویل خالی می‌ماند تا بعداً تعیین شود؛
                سفارش در آن حالت با هزینهٔ «پس از هماهنگی» ثبت می‌شود.
              </p>
            </div>
            <button
              className="admin-secondary-button"
              type="button"
              onClick={() => void seed()}
              disabled={seeding || methods.length > 0}
            >
              {seeding ? "در حال افزودن…" : methods.length > 0 ? "روش‌های ارسال وجود دارند" : "افزودن پست و پیک"}
            </button>
          </section>

          {(showForm || editing) && (
            <ShippingMethodForm
              key={editing?.id ?? `new-${formZone}`}
              zones={zones}
              initial={editing}
              defaultZoneId={formZone}
              submitLabel={editing ? "ذخیره تغییرات" : "افزودن روش ارسال"}
              onSubmit={editing ? handleUpdate : handleCreate}
              onCancel={() => {
                setEditing(null);
                setShowForm(false);
              }}
            />
          )}

          {methods.length === 0 && !showForm && !editing ? (
            <EmptyState
              title="روش ارسالی ثبت نشده است."
              hint="برای اینکه مشتری بتواند سفارش را نهایی کند، حداقل یک روش ارسال فعال بسازید یا روش‌های پیش‌فرض پست و پیک را اضافه کنید."
            />
          ) : (
            zones.map((zone) => {
              if (zone.methods.length === 0) return null;
              const locations = zone.locations.length
                ? zone.locations.map((location) => location.code).join("، ")
                : "همهٔ مناطق";
              return (
                <section className="admin-panel shipping-zone" key={zone.id}>
                  <div className="admin-panel-heading">
                    <div>
                      <span className="admin-eyebrow">منطقهٔ ارسال</span>
                      <h3>{zone.name}</h3>
                      <p className="admin-muted-note">پوشش: {locations}</p>
                    </div>
                    <button
                      className="admin-text-button"
                      type="button"
                      onClick={() => openCreate(zone.id)}
                    >
                      افزودن روش به این منطقه
                    </button>
                  </div>

                  <div className="admin-table-wrap">
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>روش</th>
                          <th>نوع</th>
                          <th>هزینه</th>
                          <th>زمان تقریبی</th>
                          <th>پوشش</th>
                          <th>وضعیت</th>
                          <th>پیش‌فرض</th>
                          <th />
                        </tr>
                      </thead>
                      <tbody>
                        {zone.methods.map((method) => (
                          <tr key={`${method.zone_id}-${method.id}`}>
                            <td>
                              <strong>{method.name_fa}</strong>
                              {method.description && <small className="admin-table-subline">{method.description}</small>}
                            </td>
                            <td>{METHOD_TYPE_LABELS[method.method_id] ?? method.method_id}</td>
                            <td>{costLabel(method.cost)}</td>
                            <td>{method.estimated_days ?? "—"}</td>
                            <td>{method.regions.length > 0 ? method.regions.join("، ") : "همهٔ مناطق"}</td>
                            <td>
                              <StatusPill
                                value={method.active ? "active" : "suspended"}
                                label={method.active ? "فعال" : "غیرفعال"}
                              />
                            </td>
                            <td>
                              {method.is_default ? (
                                <span className="shipping-default-badge">پیش‌فرض</span>
                              ) : (
                                <button
                                  className="admin-text-button"
                                  type="button"
                                  disabled={busyId === method.id || !method.active}
                                  onClick={() => void makeDefault(method)}
                                >
                                  تنظیم به‌عنوان پیش‌فرض
                                </button>
                              )}
                            </td>
                            <td>
                              <span className="admin-row-actions">
                                <button
                                  className="admin-text-button"
                                  type="button"
                                  onClick={() => {
                                    setEditing(method);
                                    setShowForm(false);
                                    setFormZone(method.zone_id);
                                  }}
                                >
                                  ویرایش
                                </button>
                                <button
                                  className="admin-text-button"
                                  type="button"
                                  disabled={busyId === method.id}
                                  onClick={() => void toggleActive(method)}
                                >
                                  {method.active ? "غیرفعال کردن" : "فعال کردن"}
                                </button>
                                <ConfirmButton
                                  label="حذف"
                                  confirmLabel="بله، حذف شود"
                                  message={`روش «${method.name_fa}» حذف شود؟`}
                                  disabled={busyId === method.id}
                                  onConfirm={() => void remove(method)}
                                />
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              );
            })
          )}

          <p className="admin-muted-note">
            هزینهٔ خالی به‌معنای «پس از هماهنگی» است و به مشتری همان‌طور نمایش داده می‌شود.
            روش پیش‌فرض و آخرین روش فعال قابل حذف نیستند؛ برای حذف، ابتدا روش دیگری را فعال/پیش‌فرض کنید.
          </p>
        </>
      )}
    </>
  );
}