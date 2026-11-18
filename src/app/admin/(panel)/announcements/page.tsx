"use client";

import { useCallback, useEffect, useState } from "react";
import {
  ArrowUpRight,
  Eye,
  Megaphone,
  PencilSimple,
} from "@phosphor-icons/react";
import {
  ConfirmButton,
  EmptyState,
  ErrorState,
  LoadingState,
  SectionHeader,
  StatusPill,
  useAdminToast,
} from "@/components/admin/ui";
import {
  createAnnouncement,
  deleteAnnouncement,
  listAnnouncements,
  updateAnnouncement,
  uploadImage,
  type AnnouncementPayload,
} from "@/services/admin";
import type { AdminAnnouncement } from "@/types/admin";

type FormState = {
  title: string;
  message: string;
  image: string;
  link: string;
  link_text: string;
  priority: string;
  style: "default" | "urgent" | "promo";
  published: boolean;
  starts_at: string;
  ends_at: string;
};

const emptyForm: FormState = {
  title: "", message: "", image: "", link: "", link_text: "",
  priority: "0", style: "default", published: true, starts_at: "", ends_at: "",
};

const statusLabels: Record<AdminAnnouncement["status"], string> = {
  draft: "پیش‌نویس",
  scheduled: "زمان‌بندی‌شده",
  published: "منتشرشده",
  expired: "منقضی",
};

function statusOf(item: AdminAnnouncement): AdminAnnouncement["status"] {
  // Server-provided status is authoritative; fall back for older payloads.
  return item.status ?? (item.published ? "published" : "draft");
}

function toForm(item: AdminAnnouncement): FormState {
  return {
    title: item.title,
    message: item.message,
    image: item.image ?? "",
    link: item.link ?? "",
    link_text: item.link_text ?? "",
    priority: String(item.priority ?? 0),
    style: item.style ?? "default",
    published: item.published,
    starts_at: item.starts_at ?? "",
    ends_at: item.ends_at ?? "",
  };
}

export default function AdminAnnouncementsPage() {
  const toast = useAdminToast();
  const [items, setItems] = useState<AdminAnnouncement[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [previewId, setPreviewId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const result = await listAnnouncements();
      setItems(result.announcements ?? []);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "خواندن اعلان‌ها ناموفق بود.");
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  const startCreate = () => {
    setEditingId(null);
    setForm(emptyForm);
    setPreviewId(null);
  };

  const startEdit = (item: AdminAnnouncement) => {
    setEditingId(item.id);
    setForm(toForm(item));
    setPreviewId(null);
  };

  const save = async () => {
    if (!form.title.trim() || !form.message.trim()) {
      toast.push("error", "عنوان و متن اعلان الزامی است.");
      return;
    }
    setSaving(true);
    const payload: AnnouncementPayload = {
      title: form.title.trim(),
      message: form.message.trim(),
      image: form.image.trim() || null,
      link: form.link.trim() || null,
      link_text: form.link_text.trim() || null,
      priority: Math.max(0, Math.min(100, Number(form.priority) || 0)),
      style: form.style,
      published: form.published,
      starts_at: form.starts_at || null,
      ends_at: form.ends_at || null,
    };
    try {
      if (editingId) {
        await updateAnnouncement(editingId, payload);
        toast.push("success", "اعلان به‌روزرسانی شد.");
      } else {
        await createAnnouncement(payload);
        toast.push("success", "اعلان منتشر شد.");
        startCreate();
      }
      await load();
    } catch (cause) {
      toast.push("error", cause instanceof Error ? cause.message : "ذخیرهٔ اعلان ناموفق بود.");
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id: string) => {
    try {
      await deleteAnnouncement(id);
      toast.push("success", "اعلان حذف شد.");
      if (editingId === id) startCreate();
      if (previewId === id) setPreviewId(null);
      await load();
    } catch (cause) {
      toast.push("error", cause instanceof Error ? cause.message : "حذف اعلان ناموفق بود.");
    }
  };

  const upload = async (file: File) => {
    setUploading(true);
    try {
      const result = await uploadImage(file);
      setForm((current) => ({ ...current, image: (result as { url?: string }).url ?? current.image }));
      toast.push("success", "تصویر آپلود شد.");
    } catch (cause) {
      toast.push("error", cause instanceof Error ? cause.message : "آپلود تصویر ناموفق بود.");
    } finally {
      setUploading(false);
    }
  };

  const preview: AnnouncementPayload = {
    title: form.title || "عنوان اعلان",
    message: form.message || "متن اعلان اینجا نمایش داده می‌شود.",
    image: form.image || null,
    link: form.link || null,
    link_text: form.link_text || null,
    priority: Math.max(0, Math.min(100, Number(form.priority) || 0)),
    style: form.style,
    published: form.published,
    starts_at: form.starts_at || null,
    ends_at: form.ends_at || null,
  };

  return (
    <div className="admin-announcements">
      <SectionHeader
        eyebrow="بازاریابی / ONYX SHOP"
        title="اعلان‌های سایت"
        action="اعلان جدید"
        onAction={startCreate}
      />

      {error && <ErrorState message={error} onRetry={() => void load()} />}
      {!error && !items && <LoadingState label="در حال خواندن اعلان‌ها…" />}
      {!error && items && items.length === 0 && (
        <EmptyState title="هنوز اعلانی ثبت نشده است." hint="اعلان‌های منتشرشده در بالای فروشگاه نمایش داده می‌شوند." />
      )}

      <div className="admin-announcements-grid">
        <div className="admin-announcements-list">
          {items?.map((item) => (
            <div key={item.id} className={`admin-announcement-card ${editingId === item.id ? "is-active" : ""}`}>
              <div className="admin-announcement-card-head">
                <div>
                  <h3>{item.title}</h3>
                  <p>{item.message.slice(0, 120)}</p>
                </div>
                <StatusPill value={statusOf(item)} label={statusLabels[statusOf(item)]} />
              </div>
              <div className="admin-announcement-dates">
                {item.starts_at && <span>از {item.starts_at}</span>}
                {item.ends_at && <span>تا {item.ends_at}</span>}
              </div>
              <div className="admin-announcement-actions">
                <button type="button" className="admin-text-button" onClick={() => startEdit(item)}>
                  <PencilSimple size={14} aria-hidden="true" /> ویرایش
                </button>
                <button type="button" className="admin-text-button" onClick={() => setPreviewId(item.id)}>
                  <Eye size={14} aria-hidden="true" /> پیش‌نمایش
                </button>
                <ConfirmButton
                  label="حذف"
                  confirmLabel="حذف قطعی"
                  message="این اعلان برای همیشه حذف شود؟"
                  onConfirm={() => void remove(item.id)}
                />
              </div>
            </div>
          ))}
        </div>

        <div className="admin-announcement-editor">
          <div className="admin-form">
            <h3>{editingId ? "ویرایش اعلان" : "اعلان جدید"}</h3>
            <div className="admin-form-grid">
              <label className="admin-form-wide">
                عنوان
                <input value={form.title} onChange={(event) => setForm((c) => ({ ...c, title: event.target.value }))} />
              </label>
              <label className="admin-form-wide">
                متن
                <textarea rows={4} value={form.message} onChange={(event) => setForm((c) => ({ ...c, message: event.target.value }))} />
              </label>
              <label className="admin-form-wide">
                تصویر (نشانی)
                <span className="admin-inline-pair">
                  <input value={form.image} onChange={(event) => setForm((c) => ({ ...c, image: event.target.value }))} placeholder="https://…" />
                  <label className="admin-secondary-button admin-file-button">
                    {uploading ? "در حال آپلود…" : "آپلود"}
                    <input
                      type="file"
                      accept="image/*"
                      hidden
                      onChange={(event) => {
                        const file = event.target.files?.[0];
                        if (file) void upload(file);
                      }}
                    />
                  </label>
                </span>
              </label>
              <label className="admin-form-wide">
                پیوند (اختیاری)
                <input dir="ltr" value={form.link} onChange={(event) => setForm((c) => ({ ...c, link: event.target.value }))} placeholder="https://…" />
              </label>
              <label className="admin-form-wide">
                متن پیوند (اختیاری)
                <input value={form.link_text} onChange={(event) => setForm((c) => ({ ...c, link_text: event.target.value }))} placeholder="مثلاً مشاهده کلکسیون" />
              </label>
              <label>
                اولویت نمایش
                <select value={form.priority} onChange={(event) => setForm((c) => ({ ...c, priority: event.target.value }))}>
                  <option value="0">عادی</option>
                  <option value="10">مهم</option>
                  <option value="20">فوری</option>
                </select>
              </label>
              <label>
                سبک نمایش
                <select value={form.style} onChange={(event) => setForm((c) => ({ ...c, style: event.target.value as FormState["style"] }))}>
                  <option value="default">کلاسیک</option>
                  <option value="promo">تبلیغاتی</option>
                  <option value="urgent">فوری</option>
                </select>
              </label>
              <label>
                تاریخ شروع
                <input type="datetime-local" value={form.starts_at} onChange={(event) => setForm((c) => ({ ...c, starts_at: event.target.value }))} />
              </label>
              <label>
                تاریخ پایان
                <input type="datetime-local" value={form.ends_at} onChange={(event) => setForm((c) => ({ ...c, ends_at: event.target.value }))} />
              </label>
              <label className="admin-check-row admin-form-wide">
                <span>
                  <input type="checkbox" checked={form.published} onChange={(event) => setForm((c) => ({ ...c, published: event.target.checked }))} />
                  انتشار در فروشگاه
                </span>
              </label>
            </div>
            <div className="admin-form-actions">
              <button type="button" className="admin-primary-button" onClick={() => void save()} disabled={saving}>
                {saving ? "در حال ذخیره…" : editingId ? "ذخیره تغییرات" : "انتشار اعلان"}
              </button>
              {editingId && (
                <button type="button" className="admin-secondary-button" onClick={startCreate}>
                  انصراف
                </button>
              )}
            </div>
          </div>

          <div className="admin-announcement-preview">
            <span className="admin-eyebrow">
              <Megaphone size={14} aria-hidden="true" /> پیش‌نمایش
            </span>
            <div className="announcement-preview-card">
              {preview.image && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={preview.image} alt="" className="announcement-preview-image" />
              )}
              <div className="announcement-preview-body">
                <strong>{preview.title}</strong>
                <p>{preview.message}</p>
                {preview.link && (
                  <span className="announcement-preview-link">
                    {preview.link_text || "مشاهده"} <ArrowUpRight size={13} aria-hidden="true" />
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {previewId && (
        <div className="admin-modal-backdrop" role="dialog" aria-modal="true" onClick={() => setPreviewId(null)}>
          <div className="admin-modal" onClick={(event) => event.stopPropagation()}>
            <button type="button" className="admin-modal-close" onClick={() => setPreviewId(null)} aria-label="بستن">
              ×
            </button>
            <AnnouncementPreview item={items?.find((item) => item.id === previewId) ?? null} />
          </div>
        </div>
      )}
    </div>
  );
}

function AnnouncementPreview({ item }: { item: AdminAnnouncement | null }) {
  if (!item) return null;
  return (
    <div className="announcement-preview-card">
      {item.image && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={item.image} alt="" className="announcement-preview-image" />
      )}
      <div className="announcement-preview-body">
        <strong>{item.title}</strong>
        <p>{item.message}</p>
        {item.link && (
          <a className="announcement-preview-link" href={item.link} target="_blank" rel="noreferrer">
            {item.link_text || "مشاهده"} <ArrowUpRight size={13} aria-hidden="true" />
          </a>
        )}
      </div>
    </div>
  );
}