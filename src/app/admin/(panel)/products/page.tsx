"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import ProductImage from "@/components/ProductImage";
import { useAdminToast, ConfirmButton, EmptyState, ErrorState, LoadingState, SectionHeader, StatusPill } from "@/components/admin/ui";
import {
  availabilityLabels,
  formatDateFa,
  formatToman,
  productStatusLabels,
  toFaDigits,
} from "@/lib/admin/labels";
import { archiveProduct, listProducts } from "@/services/admin";
import type { AdminProductImage, AdminProductListPage } from "@/types/admin";
import { Plus } from "@phosphor-icons/react";

const statusOptions = [
  { value: "", label: "همه" },
  { value: "published", label: "منتشر شده" },
  { value: "draft", label: "پیش‌نویس" },
  { value: "archived", label: "بایگانی" },
];

/**
 * Thumbnail source for a list row.
 * WooCommerce rows carry the WordPress media URL in `src`; Directus rows only
 * carry the file id, which is served through the authenticated asset proxy.
 */
function thumbnailSrc(image: AdminProductImage | undefined): string {
  return image?.src ?? (image?.image ? `/api/assets/${image.image}` : "/hero-eyewear-fallback.svg");
}

export default function AdminProductsPage() {
  const toast = useAdminToast();
  const router = useRouter();
  const [result, setResult] = useState<AdminProductListPage | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [archivingId, setArchivingId] = useState<number | null>(null);

  const load = useCallback(async () => {
    try {
      setResult(await listProducts({ page, perPage: 20, q: query, status }));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "خواندن محصولات ناموفق بود.");
    }
  }, [page, query, status]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- بارگذاری اولیهٔ داده‌ها پس از نصب
    void load();
  }, [load]);

  const archive = async (product: { id: number; name_fa: string }) => {
    setArchivingId(product.id);
    try {
      await archiveProduct(product.id);
      toast.push("success", `«${product.name_fa}» بایگانی شد و از فروشگاه حذف شد.`);
      await load();
    } catch (cause) {
      toast.push("error", cause instanceof Error ? cause.message : "بایگانی محصول ناموفق بود.");
    } finally {
      setArchivingId(null);
    }
  };

  return (
    <>
      <SectionHeader
        eyebrow="کاتالوگ / مدیریت"
        title="محصولات"
        action="محصول جدید"
        onAction={() => router.push("/admin/products/new")}
      />
      <div className="admin-toolbar">
        <label className="admin-search">
          جست‌وجوی محصول
          <input
            value={query}
            placeholder="نام یا نام‌گذاری انگلیسی"
            onChange={(event) => {
              setQuery(event.target.value);
              setPage(1);
            }}
          />
        </label>
        <label className="admin-search">
          وضعیت
          <select
            value={status}
            onChange={(event) => {
              setStatus(event.target.value);
              setPage(1);
            }}
          >
            {statusOptions.map((option) => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </select>
        </label>
        {result && <span>{toFaDigits(result.total)} محصول</span>}
      </div>

      {error ? (
        <ErrorState message={error} onRetry={() => void load()} />
      ) : !result ? (
        <LoadingState />
      ) : result.products.length === 0 ? (
        <EmptyState
          title="محصولی پیدا نشد."
          hint="می‌توانید نخستین محصول را با دکمهٔ «محصول جدید» بسازید."
          action="افزودن محصول"
          onAction={() => router.push("/admin/products/new")}
        />
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>محصول</th>
                <th>SKU</th>
                <th>قیمت</th>
                <th>موجودی</th>
                <th>وضعیت انتشار</th>
                <th>تاریخ</th>
                <th>
                  <span className="sr-only">عملیات</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {result.products.map((product) => (
                <tr key={product.id}>
                  <td>
                    <div className="admin-product-cell">
                      <span className="admin-thumb">
                        <ProductImage
                          src={thumbnailSrc(product.images[0])}
                          alt=""
                          productName={product.name_fa}
                          fill
                          sizes="48px"
                        />
                      </span>
                      <span className="admin-product-name">
                        <strong>{product.name_fa}</strong>
                        <small>{product.category_id?.name_fa ?? "بدون دسته"}</small>
                      </span>
                    </div>
                  </td>
                  <td dir="ltr">{product.sku}</td>
                  <td>
                    {product.sale_price && Number(product.sale_price) > 0 ? (
                      <span className="admin-price-stack">
                        <strong>{formatToman(product.sale_price)}</strong>
                        <s>{formatToman(product.price)}</s>
                      </span>
                    ) : (
                      formatToman(product.price)
                    )}
                  </td>
                  <td>
                    {toFaDigits(product.stock_quantity)} · {availabilityLabels[product.availability] ?? product.availability}
                  </td>
                  <td>
                    <StatusPill value={product.status} label={productStatusLabels[product.status] ?? product.status} />
                  </td>
                  <td>{formatDateFa(product.date_created)}</td>
                  <td>
                    <div className="admin-row-actions">
                      <Link className="admin-text-button" href={`/admin/products/${product.id}`}>
                        ویرایش
                      </Link>
                      {product.status !== "archived" && (
                        <ConfirmButton
                          label="بایگانی"
                          confirmLabel="بله، بایگانی شود"
                          message={`«${product.name_fa}» از فروشگاه حذف می‌شود.`}
                          onConfirm={() => void archive(product)}
                          disabled={archivingId === product.id}
                        />
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {result && result.totalPages > 1 && (
        <nav className="admin-pagination" aria-label="صفحه‌بندی محصولات">
          <button type="button" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>
            قبلی
          </button>
          <span>
            صفحه {toFaDigits(page)} از {toFaDigits(result.totalPages)}
          </span>
          <button type="button" disabled={page >= result.totalPages} onClick={() => setPage((value) => value + 1)}>
            بعدی
          </button>
        </nav>
      )}
      <p className="admin-muted-note">
        <Plus size={11} aria-hidden="true" /> تغییر موجودی از داخل صفحهٔ ویرایش محصول و با ثبت «دلیل تغییر» انجام می‌شود تا سابقهٔ انبار دقیق بماند.
      </p>
    </>
  );
}
