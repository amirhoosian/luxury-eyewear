"use client";

import { useRef, useState } from "react";
import ProductImage from "@/components/ProductImage";
import { uploadImage } from "@/services/admin";
import { Trash } from "@phosphor-icons/react";

export type GalleryImage = { image: string; src?: string | null; alt_text_fa: string | null; alt_text_en: string | null };

const MAX_FILE_SIZE = 8 * 1024 * 1024;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/svg+xml"];

/**
 * مدیریت تصاویر گالری محصول: آپلود (فقط مالک)، پیش‌نمایش، حذف و جابه‌جایی.
 * تصویر نخست به‌عنوان تصویر اصلی ذخیره می‌شود.
 */
export default function ProductImages({ images, onChange, canUpload, onRemove }: {
  images: GalleryImage[];
  onChange: (images: GalleryImage[]) => void;
  canUpload: boolean;
  /** Called when the admin explicitly removes an image (used to track deletions). */
  onRemove?: (image: GalleryImage) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const pick = async (files: FileList | null) => {
    setUploadError(null);
    if (!files || files.length === 0) return;
    const accepted: File[] = [];
    for (const file of Array.from(files)) {
      if (!ALLOWED_TYPES.includes(file.type)) {
        setUploadError(`قالب «${file.name}» پشتیبانی نمی‌شود؛ JPG، PNG، WebP، GIF یا SVG انتخاب کنید.`);
        continue;
      }
      if (file.size > MAX_FILE_SIZE) {
        setUploadError(`حجم «${file.name}» بیش از ۸ مگابایت است.`);
        continue;
      }
      accepted.push(file);
    }
    if (accepted.length === 0) return;
    setUploading(true);
    try {
      const uploaded: GalleryImage[] = [];
      for (const file of accepted) {
        const { fileId, url } = await uploadImage(file);
        uploaded.push({ image: fileId, src: url ?? null, alt_text_fa: null, alt_text_en: null });
      }
      onChange([...images, ...uploaded]);
    } catch (cause) {
      setUploadError(cause instanceof Error ? cause.message : "آپلود تصویر ناموفق بود.");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const move = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= images.length) return;
    const next = [...images];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  };

  const remove = (index: number) => {
    const target = images[index];
    if (!target) return;
    // Explicit deletion only: the form forwards this id to the backend.
    onRemove?.(target);
    onChange(images.filter((_, current) => current !== index));
  };

  const setAlt = (index: number, alt: string) => {
    onChange(images.map((image, current) => (current === index ? { ...image, alt_text_fa: alt || null } : image)));
  };

  return (
    <div className="admin-image-manager">
      {canUpload ? (
        <label className={`admin-upload-box ${uploading ? "is-busy" : ""}`}>
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            multiple
            className="sr-only"
            onChange={(event) => void pick(event.target.files)}
          />
          {uploading ? "در حال آپلود…" : "انتخاب تصویر برای آپلود (می‌توانید چند تصویر بگیرید)"}
        </label>
      ) : (
        <p className="admin-muted-note">
          آپلود تصویر فقط برای مالک فروشگاه فعال است؛ مدیر می‌تواند تصاویرِ آپلودشده را مرتب یا حذف کند.
        </p>
      )}
      {uploadError && <p className="form-error" role="alert">{uploadError}</p>}
      {images.length === 0 ? (
        <p className="admin-muted-note">هنوز تصویری اضافه نشده است. تصویر نخست، تصویر اصلی محصول می‌شود.</p>
      ) : (
        <ul className="admin-image-list">
          {images.map((image, index) => (
            <li key={`${image.image}-${index}`} className="admin-image-item">
              <span className="admin-image-thumb">
                <ProductImage src={image.src ?? `/api/assets/${image.image}`} alt={image.alt_text_fa ?? "تصویر محصول"} fill sizes="96px" />
              </span>
              <span className="admin-image-controls">
                {index === 0 && <small className="admin-image-main-tag">تصویر اصلی</small>}
                <input
                  value={image.alt_text_fa ?? ""}
                  placeholder="متن جایگزین (فارسی)"
                  aria-label={`متن جایگزین تصویر ${index + 1}`}
                  onChange={(event) => setAlt(index, event.target.value)}
                />
                <span className="admin-row-actions">
                  <button className="admin-text-button" type="button" onClick={() => move(index, -1)} disabled={index === 0}>بالا</button>
                  <button className="admin-text-button" type="button" onClick={() => move(index, 1)} disabled={index === images.length - 1}>پایین</button>
                  <button className="admin-text-button danger" type="button" aria-label="حذف تصویر" onClick={() => remove(index)}>
                    <Trash size={13} aria-hidden="true" /> حذف
                  </button>
                </span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
