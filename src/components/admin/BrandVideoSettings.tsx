"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowClockwise } from "@phosphor-icons/react";
import { useAdminToast } from "@/components/admin/ui";
import {
  getBrandVideoSettings,
  saveBrandVideoSettings,
  uploadMedia,
  type BrandVideoInput,
} from "@/services/admin";
import type { BrandVideoConfig } from "@/types/admin";

const DEFAULT_VIDEO = "/videos/brand-film.mp4";
const DEFAULT_POSTER = "/images/hero/onyx-campaign-hero.jpg";
const MAX_VIDEO_SIZE = 64 * 1024 * 1024;
const MAX_POSTER_SIZE = 8 * 1024 * 1024;
const VIDEO_TYPES = ["video/mp4", "video/webm", "video/ogg"];
const POSTER_TYPES = ["image/jpeg", "image/png", "image/webp"];

export default function BrandVideoSettings() {
  const toast = useAdminToast();
  const [config, setConfig] = useState<BrandVideoConfig | null>(null);
  const [enabled, setEnabled] = useState(true);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [videoUrl, setVideoUrl] = useState("");
  const [posterUrl, setPosterUrl] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState<"video" | "poster" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const videoInput = useRef<HTMLInputElement>(null);
  const posterInput = useRef<HTMLInputElement>(null);

  const applyConfig = useCallback((next: BrandVideoConfig) => {
    setConfig(next);
    setEnabled(next.enabled);
    setTitle(next.title);
    setDescription(next.description);
    setVideoUrl(next.videoUrl);
    setPosterUrl(next.posterUrl);
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await getBrandVideoSettings();
      applyConfig(result.config);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "خواندن تنظیمات ویدیو ناموفق بود.");
    } finally {
      setLoading(false);
    }
  }, [applyConfig]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial fetch after mount
    void load();
  }, [load]);

  const upload = async (file: File | undefined, kind: "video" | "poster") => {
    if (!file) return;
    setError(null);
    const isVideo = kind === "video";
    const allowed = isVideo ? VIDEO_TYPES : POSTER_TYPES;
    const maxSize = isVideo ? MAX_VIDEO_SIZE : MAX_POSTER_SIZE;

    if (!allowed.includes(file.type)) {
      setError(isVideo ? "قالب ویدیو باید MP4، WebM یا Ogg باشد." : "قالب کاور باید JPG، PNG یا WebP باشد.");
      return;
    }
    if (file.size > maxSize) {
      setError(isVideo ? "حجم ویدیو بیش از ۶۴ مگابایت است." : "حجم کاور بیش از ۸ مگابایت است.");
      return;
    }

    setUploading(kind);
    try {
      const result = await uploadMedia(file);
      if (isVideo) setVideoUrl(result.url);
      else setPosterUrl(result.url);
      toast.push("success", isVideo ? "ویدیو آپلود شد." : "تصویر کاور آپلود شد.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "آپلود فایل ناموفق بود.");
    } finally {
      setUploading(null);
      if (videoInput.current) videoInput.current.value = "";
      if (posterInput.current) posterInput.current.value = "";
    }
  };

  const save = async (reset = false) => {
    setSaving(true);
    setError(null);
    try {
      const input: BrandVideoInput = reset
        ? { action: "reset" }
        : {
            action: "save",
            enabled,
            title,
            description,
            video_url: videoUrl,
            poster_url: posterUrl,
          };
      const result = await saveBrandVideoSettings(input);
      applyConfig(result.config);
      toast.push("success", reset ? "ویدیوی پیش‌فرض بازگردانده شد." : "ویدیوی برند ذخیره شد.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "ذخیرهٔ ویدیوی برند ناموفق بود.");
    } finally {
      setSaving(false);
    }
  };

  const previewVideo = videoUrl || DEFAULT_VIDEO;
  const previewPoster = posterUrl || DEFAULT_POSTER;

  return (
    <section className="admin-form">
      <h3>ویدیوی برند</h3>
      {loading ? (
        <p className="admin-muted-note">در حال خواندن تنظیمات ویدیو…</p>
      ) : config ? (
        <>
          <div className="brand-video-admin-preview">
            <video src={previewVideo} poster={previewPoster} controls preload="metadata" playsInline />
          </div>
          <p className="admin-muted-note">
            {config.isDefault
              ? "در حال استفاده از ویدیوی پیش‌فرض ONYX. برای جایگزینی، فایل جدید آپلود کنید یا آدرس ویدیو را وارد کنید."
              : "ویدیوی سفارشی فروشگاه در حال نمایش است."}
          </p>

          <div className="admin-form-grid">
            <label className="admin-form-wide">
              عنوان ویدیو
              <input
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="عنوان ویدیوی برند"
                maxLength={120}
              />
            </label>
            <label className="admin-form-wide">
              توضیح کوتاه
              <textarea
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="توضیح کوتاه درباره ویدیو"
                rows={3}
                maxLength={600}
              />
            </label>

            <label>
              آدرس ویدیو (اختیاری)
              <input
                value={videoUrl}
                onChange={(event) => setVideoUrl(event.target.value)}
                placeholder="https://example.com/video.mp4"
                inputMode="url"
              />
            </label>
            <label>
              آپلود ویدیو
              <input
                ref={videoInput}
                type="file"
                accept="video/mp4,video/webm,video/ogg,.mp4,.webm,.ogv"
                onChange={(event) => void upload(event.target.files?.[0], "video")}
                disabled={uploading !== null}
              />
              <span className="admin-muted-note">
                {uploading === "video" ? "در حال آپلود ویدیو…" : "MP4/WebM، حداکثر ۶۴ مگابایت"}
              </span>
            </label>

            <label>
              آدرس تصویر کاور (اختیاری)
              <input
                value={posterUrl}
                onChange={(event) => setPosterUrl(event.target.value)}
                placeholder="https://example.com/poster.jpg"
                inputMode="url"
              />
            </label>
            <label>
              آپلود تصویر کاور
              <input
                ref={posterInput}
                type="file"
                accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
                onChange={(event) => void upload(event.target.files?.[0], "poster")}
                disabled={uploading !== null}
              />
              <span className="admin-muted-note">
                {uploading === "poster" ? "در حال آپلود کاور…" : "JPG/PNG/WebP، حداکثر ۸ مگابایت"}
              </span>
            </label>
          </div>

          <label className="admin-check-row">
            <input type="checkbox" checked={enabled} onChange={(event) => setEnabled(event.target.checked)} />
            نمایش بخش ویدیو در صفحه اصلی
          </label>

          {error && <p className="form-error" role="alert">{error}</p>}

          <div className="brand-video-admin-actions">
            <button type="button" className="admin-primary-button" onClick={() => void save(false)} disabled={saving}>
              {saving ? "در حال ذخیره…" : "ذخیره ویدیوی برند"}
            </button>
            <button type="button" className="admin-secondary-button" onClick={() => void save(true)} disabled={saving}>
              <ArrowClockwise size={14} aria-hidden="true" />
              بازگردانی ویدیوی پیش‌فرض
            </button>
          </div>
        </>
      ) : (
        <p className="form-error" role="alert">{error ?? "تنظیمات ویدیو در دسترس نیست."}</p>
      )}
    </section>
  );
}