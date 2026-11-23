"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import ProductImages, { type GalleryImage } from "@/components/admin/ProductImages";
import { useAdminSession, useAdminToast } from "@/components/admin/ui";
import { formatToman, toFaDigits } from "@/lib/admin/labels";
import {
  adjustInventory,
  AdminApiError,
  createProduct,
  createTaxonomy,
  getTaxonomies,
  updateProduct,
  type ProductPayload,
} from "@/services/admin";
import type { AdminProduct, AdminTaxonomy } from "@/types/admin";

type FormState = {
  name_fa: string;
  name_en: string;
  slug: string;
  sku: string;
  description_fa: string;
  description_en: string;
  price: string;
  sale_price: string;
  category_id: string;
  brand_id: string;
  status: "published" | "draft";
  availability: "in_stock" | "out_of_stock" | "preorder";
  is_featured: boolean;
  frame_material: string;
  frame_shape: string;
  lens_type: string;
  lens_color: string;
  frame_color: string;
  target_audience: string;
  uv_protection: string;
};

function toFormState(product: AdminProduct | null): FormState {
  return {
    name_fa: product?.name_fa ?? "",
    name_en: product?.name_en ?? "",
    slug: product?.slug ?? "",
    sku: product?.sku ?? "",
    description_fa: product?.description_fa ?? "",
    description_en: product?.description_en ?? "",
    price: product?.price ? String(Number(product.price)) : "",
    sale_price: product?.sale_price ? String(Number(product.sale_price)) : "",
    category_id: product?.category_id ? String(product.category_id.id) : "",
    brand_id: product?.brand_id ? String(product.brand_id.id) : "",
    status: product?.status === "archived" ? "draft" : (product?.status ?? "draft"),
    availability: product?.availability ?? "in_stock",
    is_featured: Boolean(product?.is_featured),
    frame_material: product?.frame_material ?? "",
    frame_shape: product?.frame_shape ?? "",
    lens_type: product?.lens_type ?? "",
    lens_color: product?.lens_color ?? "",
    frame_color: product?.frame_color ?? "",
    target_audience: product?.target_audience ?? "",
    uv_protection: product?.uv_protection ?? "",
  };
}

const frameShapes = ["گرد", "مربع", "کِت‌آی", "هفت‌وهشت", "صورت‌گرد بزرگ", "طیفی", "خلبانی", "ویفرر", "مستطیل", "ورزشی", "شیلد"];
const targetAudiences = ["زنانه", "مردانه", "بی‌جنسیت", "کودکان"];
const uvOptions = ["UV400", "UV320", "Polarized", "بدون محافظت"];

/**
 * فرم راه‌نمادار ساخت و ویرایش محصول. موجودی فقط با «تنظیم موجودی» و ثبت
 * دلیل تغییر تغییر می‌کند (سیاست بک‌اند: مدیر اجازهٔ ویرایش مستقیم ندارد).
 */
export default function ProductForm({ product }: { product: AdminProduct | null }) {
  const router = useRouter();
  const toast = useAdminToast();
  const session = useAdminSession();
  const isEdit = product !== null;
  const [state, setState] = useState<FormState>(() => toFormState(product));
  const [images, setImages] = useState<GalleryImage[]>(
    (product?.images ?? [])
      .map((image) => ({
        image: image.image ?? "",
        src: image.src ?? null,
        alt_text_fa: image.alt_text_fa,
        alt_text_en: image.alt_text_en,
      }))
      .filter((image) => image.image),
  );
  /** Image ids the admin explicitly removed; only these may be deleted on save. */
  const [removedImageIds, setRemovedImageIds] = useState<string[]>([]);

  const handleRemove = (removed: GalleryImage) => {
    if (!removed.image) return;
    setRemovedImageIds((prev) => (prev.includes(removed.image) ? prev : [...prev, removed.image]));
  };
  const [taxonomies, setTaxonomies] = useState<{ categories: AdminTaxonomy[]; brands: AdminTaxonomy[] } | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [isSaving, setIsSaving] = useState<"draft" | "publish" | null>(null);
  const [stockChange, setStockChange] = useState("");
  const [stockReason, setStockReason] = useState("");
  const [isAdjustingStock, setIsAdjustingStock] = useState(false);

  useEffect(() => {
    let cancelled = false;
    getTaxonomies()
      .then((result) => {
        if (!cancelled) setTaxonomies(result);
      })
      .catch(() => {
        if (!cancelled) toast.push("error", "خواندن دسته‌بندی‌ها و برندها ناموفق بود.");
      });
    return () => {
      cancelled = true;
    };
    // toast.push پایدار است و نیازی به وابستگی نیست.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setState((current) => ({ ...current, [key]: value }));
    setFieldErrors((current) => {
      if (!current[key]) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
  };

  const validate = (target: "draft" | "publish"): boolean => {
    const errors: Record<string, string> = {};
    if (!state.name_fa.trim()) errors.name_fa = "نام فارسی محصول الزامی است.";
    if (!state.sku.trim()) errors.sku = "کد محصول (SKU) الزامی است.";
    const price = Number(state.price);
    if (!state.price || !Number.isFinite(price) || price <= 0) errors.price = "قیمت باید عددی بزرگ‌تر از صفر باشد.";
    if (state.sale_price) {
      const sale = Number(state.sale_price);
      if (!Number.isFinite(sale) || sale <= 0) errors.sale_price = "قیمت با تخفیف باید عددی بزرگ‌تر از صفر باشد.";
      else if (Number.isFinite(price) && sale >= price) errors.sale_price = "قیمت با تخفیف باید از قیمت اصلی کمتر باشد.";
    }
    if (target === "publish" && !state.category_id) errors.category_id = "برای انتشار، انتخاب دسته‌بندی الزامی است.";
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const save = async (target: "draft" | "publish") => {
    if (!validate(target)) {
      toast.push("error", "لطفاً خطاهای فرم را برطرف کنید.");
      return;
    }
    setIsSaving(target);
    const payload: ProductPayload = {
      name_fa: state.name_fa.trim(),
      name_en: state.name_en.trim() || null,
      slug: state.slug.trim() || undefined,
      sku: state.sku.trim(),
      description_fa: state.description_fa.trim() || null,
      description_en: state.description_en.trim() || null,
      price: Number(state.price).toFixed(2),
      sale_price: state.sale_price ? Number(state.sale_price).toFixed(2) : null,
      category_id: state.category_id ? Number(state.category_id) : null,
      brand_id: state.brand_id ? Number(state.brand_id) : null,
      status: target === "publish" ? "published" : isEdit ? state.status : "draft",
      availability: state.availability,
      is_featured: state.is_featured,
      frame_material: state.frame_material.trim() || null,
      frame_shape: state.frame_shape.trim() || null,
      lens_type: state.lens_type.trim() || null,
      lens_color: state.lens_color.trim() || null,
      frame_color: state.frame_color.trim() || null,
      target_audience: state.target_audience.trim() || null,
      uv_protection: state.uv_protection.trim() || null,
      main_image: images[0]?.image ?? null,
      images: images.filter((img) => img.image).map((image) => ({ image: image.image, alt_text_fa: image.alt_text_fa, alt_text_en: image.alt_text_en })),
      removedImageIds,
    };
    try {
      if (isEdit && product) {
        await updateProduct(product.id, payload);
        toast.push("success", target === "publish" ? "محصول منتشر شد." : "تغییرات ذخیره شد.");
        setRemovedImageIds([]);
        setState((current) => ({ ...current, status: target === "publish" ? "published" : current.status }));
      } else {
        const created = await createProduct({ ...payload, status: target === "publish" ? "published" : "draft" });
        toast.push("success", "محصول ساخته شد.");
        router.replace(`/admin/products/${created.id}`);
        return;
      }
    } catch (cause) {
      if (cause instanceof AdminApiError && cause.fields) {
        setFieldErrors((current) => ({ ...current, ...cause.fields }));
      }
      toast.push("error", cause instanceof Error ? cause.message : "ذخیرهٔ محصول ناموفق بود.");
    } finally {
      setIsSaving(null);
    }
  };

  const submitStock = async (event: FormEvent) => {
    event.preventDefault();
    if (!product) return;
    const change = Number(stockChange);
    if (!Number.isInteger(change) || change === 0) {
      toast.push("error", "تغییر موجودی باید عدد صحیح غیر صفر باشد.");
      return;
    }
    if (!stockReason.trim()) {
      toast.push("error", "ذکر دلیل تغییر موجودی الزامی است.");
      return;
    }
    setIsAdjustingStock(true);
    try {
      await adjustInventory({ product_id: product.id, quantity_change: change, reason: stockReason.trim() });
      toast.push("success", "موجودی به‌روزرسانی شد.");
      setStockChange("");
      setStockReason("");
      router.refresh();
    } catch (cause) {
      toast.push("error", cause instanceof Error ? cause.message : "تنظیم موجودی ناموفق بود.");
    } finally {
      setIsAdjustingStock(false);
    }
  };

  const addCategory = async () => {
    const name = window.prompt("نام دسته‌بندی جدید (فارسی):");
    if (!name?.trim()) return;
    try {
      await createTaxonomy({ kind: "category", name_fa: name.trim() });
      setTaxonomies(await getTaxonomies());
      toast.push("success", "دسته‌بندی ساخته شد.");
    } catch (cause) {
      toast.push("error", cause instanceof Error ? cause.message : "ساخت دسته‌بندی ناموفق بود.");
    }
  };

  return (
    <div className="admin-form-stack">
      <section className="admin-form">
        <h3>اطلاعات اصلی</h3>
        <div className="admin-form-grid">
          <label>
            نام فارسی محصول *
            <input value={state.name_fa} onChange={(event) => set("name_fa", event.target.value)} aria-invalid={Boolean(fieldErrors.name_fa)} />
            {fieldErrors.name_fa && <small className="field-error">{fieldErrors.name_fa}</small>}
          </label>
          <label>
            نام انگلیسی
            <input value={state.name_en} dir="ltr" onChange={(event) => set("name_en", event.target.value)} />
          </label>
          <label>
            شناسهٔ در نشانی (اسلاگ)
            <input value={state.slug} dir="ltr" placeholder="مثلاً ayna-roshan" onChange={(event) => set("slug", event.target.value)} />
            <small>اگر خالی بماند از نام محصول ساخته می‌شود.</small>
          </label>
          <label>
            کد محصول (SKU) *
            <input value={state.sku} dir="ltr" onChange={(event) => set("sku", event.target.value)} aria-invalid={Boolean(fieldErrors.sku)} />
            {fieldErrors.sku && <small className="field-error">{fieldErrors.sku}</small>}
          </label>
          <label className="admin-form-wide">
            توضیح فارسی
            <textarea rows={4} value={state.description_fa} onChange={(event) => set("description_fa", event.target.value)} />
          </label>
          <label className="admin-form-wide">
            توضیح انگلیسی
            <textarea rows={3} dir="ltr" value={state.description_en} onChange={(event) => set("description_en", event.target.value)} />
          </label>
        </div>
      </section>

      <section className="admin-form">
        <h3>قیمت‌گذاری</h3>
        <div className="admin-form-grid">
          <label>
            قیمت (تومان) *
            <input type="number" inputMode="decimal" min="0" value={state.price} onChange={(event) => set("price", event.target.value)} aria-invalid={Boolean(fieldErrors.price)} />
            {fieldErrors.price && <small className="field-error">{fieldErrors.price}</small>}
          </label>
          <label>
            قیمت با تخفیف (تومان)
            <input type="number" inputMode="decimal" min="0" value={state.sale_price} onChange={(event) => set("sale_price", event.target.value)} aria-invalid={Boolean(fieldErrors.sale_price)} />
            {fieldErrors.sale_price && <small className="field-error">{fieldErrors.sale_price}</small>}
          </label>
        </div>
      </section>

      <section className="admin-form">
        <h3>دسته‌بندی و برند</h3>
        <div className="admin-form-grid">
          <label>
            دسته‌بندی *
            <span className="admin-inline-pair">
              <select value={state.category_id} onChange={(event) => set("category_id", event.target.value)}>
                <option value="">انتخاب کنید…</option>
                {taxonomies?.categories.map((category) => (
                  <option key={category.id} value={category.id}>{category.name_fa}</option>
                ))}
              </select>
              <button className="admin-secondary-button" type="button" onClick={() => void addCategory()}>دستهٔ جدید</button>
            </span>
            {fieldErrors.category_id && <small className="field-error">{fieldErrors.category_id}</small>}
          </label>
          <label>
            برند
            <select value={state.brand_id} onChange={(event) => set("brand_id", event.target.value)}>
              <option value="">بدون برند</option>
              {taxonomies?.brands.map((brand) => (
                <option key={brand.id} value={brand.id}>{brand.name_fa}</option>
              ))}
            </select>
          </label>
        </div>
      </section>

      <section className="admin-form">
        <h3>نمایش در فروشگاه</h3>
        <div className="admin-form-grid">
          <label>
            وضعیت انتشار
            <select value={state.status} onChange={(event) => set("status", event.target.value as FormState["status"])}>
              <option value="draft">پیش‌نویس</option>
              <option value="published">منتشر شده</option>
            </select>
          </label>
          <label>
            وضعیت موجودی
            <select value={state.availability} onChange={(event) => set("availability", event.target.value as FormState["availability"])}>
              <option value="in_stock">موجود</option>
              <option value="out_of_stock">ناموجود</option>
              <option value="preorder">پیش‌خرید</option>
            </select>
          </label>
          <label className="admin-check-row">
            <span>
              <input type="checkbox" checked={state.is_featured} onChange={(event) => set("is_featured", event.target.checked)} /> محصول ویژه (در بخش منتخب فروشگاه نمایش داده می‌شود)
            </span>
          </label>
        </div>
      </section>

      <section className="admin-form">
        <h3>ویژگی‌های فریم و عدسی</h3>
        <div className="admin-form-grid">
          <label>
            جنس فریم
            <input value={state.frame_material} onChange={(event) => set("frame_material", event.target.value)} />
          </label>
          <label>
            فرم فریم
            <input list="admin-frame-shapes" value={state.frame_shape} onChange={(event) => set("frame_shape", event.target.value)} />
            <datalist id="admin-frame-shapes">
              {frameShapes.map((shape) => <option key={shape} value={shape} />)}
            </datalist>
          </label>
          <label>
            نوع عدسی
            <input value={state.lens_type} onChange={(event) => set("lens_type", event.target.value)} />
          </label>
          <label>
            رنگ عدسی
            <input value={state.lens_color} onChange={(event) => set("lens_color", event.target.value)} />
          </label>
          <label>
            رنگ فریم
            <input value={state.frame_color} onChange={(event) => set("frame_color", event.target.value)} />
          </label>
          <label>
            مناسب برای
            <input list="admin-target-audience" value={state.target_audience} onChange={(event) => set("target_audience", event.target.value)} />
            <datalist id="admin-target-audience">
              {targetAudiences.map((audience) => <option key={audience} value={audience} />)}
            </datalist>
          </label>
          <label>
            محافظت UV
            <input list="admin-uv-protection" value={state.uv_protection} onChange={(event) => set("uv_protection", event.target.value)} />
            <datalist id="admin-uv-protection">
              {uvOptions.map((option) => <option key={option} value={option} />)}
            </datalist>
          </label>
        </div>
      </section>

      <section className="admin-form">
        <h3>تصاویر محصول</h3>
        <ProductImages images={images} onChange={setImages} canUpload={session.role === "owner"} onRemove={handleRemove} />
      </section>

      {isEdit && product && (
        <section className="admin-form">
          <h3>موجودی انبار</h3>
          <p className="admin-muted-note">
            موجودی فعلی: <strong>{toFaDigits(product.stock_quantity)} عدد</strong> — برای تغییر، مقدار تغییر (مثلاً ۵ یا ‎-۳‎) و دلیل را ثبت کنید.
          </p>
          <form className="admin-inline-form" onSubmit={submitStock}>
            <div className="admin-form-grid">
              <label>
                تغییر موجودی
                <input
                  type="number"
                  inputMode="numeric"
                  value={stockChange}
                  placeholder="مثلاً ۱۰ یا ‎-۲"
                  onChange={(event) => setStockChange(event.target.value)}
                />
              </label>
              <label>
                دلیل تغییر
                <input value={stockReason} placeholder="مثلاً شمارش انبار" onChange={(event) => setStockReason(event.target.value)} />
              </label>
            </div>
            <button className="admin-secondary-button" type="submit" disabled={isAdjustingStock}>
              {isAdjustingStock ? "در حال ثبت…" : "ثبت تغییر موجودی"}
            </button>
          </form>
          <p className="admin-muted-note">ارزش فعلی انبار این محصول: {formatToman(product.stock_quantity * Number(product.price || 0))}</p>
        </section>
      )}

      <div className="admin-form-actions">
        <button className="admin-primary-button" type="button" disabled={isSaving !== null} onClick={() => void save("publish")}>
          {isSaving === "publish" ? "در حال انتشار…" : isEdit ? "ذخیره و انتشار" : "انتشار محصول"}
        </button>
        <button className="admin-secondary-button" type="button" disabled={isSaving !== null} onClick={() => void save("draft")}>
          {isSaving === "draft" ? "در حال ذخیره…" : isEdit ? "ذخیره بدون تغییر وضعیت انتشار" : "ذخیرهٔ پیش‌نویس"}
        </button>
        <p className="admin-muted-note">
          «انتشار» محصول را در فروشگاه نشان می‌دهد؛ «پیش‌نویس» فقط در پنل ذخیره می‌شود.
        </p>
      </div>
    </div>
  );
}
