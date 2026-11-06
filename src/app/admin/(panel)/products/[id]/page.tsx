"use client";

import { Suspense, use, useEffect, useState } from "react";
import Link from "next/link";
import ProductForm from "@/components/admin/ProductForm";
import { EmptyState, ErrorState, LoadingState, SectionHeader, StatusPill } from "@/components/admin/ui";
import { formatDateFa, productStatusLabels, toFaDigits } from "@/lib/admin/labels";
import { getProduct } from "@/services/admin";
import type { AdminProduct } from "@/types/admin";

export default function AdminEditProductPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<LoadingState />}>
      <EditProductInner params={params} />
    </Suspense>
  );
}

function EditProductInner({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [product, setProduct] = useState<AdminProduct | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    getProduct(id)
      .then((result) => {
        if (!cancelled) setProduct(result);
      })
      .catch((cause: unknown) => {
        if (!cancelled) setError(cause instanceof Error ? cause.message : "خواندن محصول ناموفق بود.");
      });
    return () => {
      cancelled = true;
    };
  }, [id, reloadKey]);

  if (error) {
    return (
      <>
        <SectionHeader eyebrow="کاتالوگ / ویرایش محصول" title="ویرایش محصول" />
        <ErrorState message={error} onRetry={() => setReloadKey((key) => key + 1)} />
      </>
    );
  }
  if (!product) {
    return (
      <>
        <SectionHeader eyebrow="کاتالوگ / ویرایش محصول" title="ویرایش محصول" />
        <LoadingState />
      </>
    );
  }

  return (
    <>
      <SectionHeader eyebrow="کاتالوگ / ویرایش محصول" title={product.name_fa} />
      <div className="admin-edit-meta">
        <span>SKU: <b dir="ltr">{product.sku}</b></span>
        <StatusPill value={product.status} label={productStatusLabels[product.status] ?? product.status} />
        <span>موجودی: {toFaDigits(product.stock_quantity)}</span>
        <span>ایجاد: {formatDateFa(product.date_created)}</span>
        <Link href={`/product/${product.slug}`} className="admin-text-button">مشاهده در فروشگاه</Link>
        {product.status === "archived" && (
          <EmptyState title="این محصول بایگانی شده است." hint="برای بازگرداندن، وضعیت انتشار را تغییر دهید و ذخیره کنید." />
        )}
      </div>
      <ProductForm key={`${product.id}-${reloadKey}`} product={product} />
    </>
  );
}
