"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ConfirmButton, EmptyState, ErrorState, LoadingState, SectionHeader, StatusPill, useAdminToast } from "@/components/admin/ui";
import { formatDateFa, reviewStatusLabels, toFaDigits } from "@/lib/admin/labels";
import { deleteReview, listReviews, setReviewStatus } from "@/services/admin";
import type { AdminReview } from "@/types/admin";

const filters = [
  { value: "pending", label: "در انتظار بررسی" },
  { value: "published", label: "تأیید شده" },
  { value: "rejected", label: "رد شده" },
  { value: "", label: "همه" },
];

/** پالایش دیدگاه‌های محصول: تأیید، رد و حذف با تأیید. */
export default function AdminReviewsPage() {
  const toast = useAdminToast();
  const [reviews, setReviews] = useState<AdminReview[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState("pending");

  const load = useCallback(async () => {
    try {
      const result = await listReviews(status || undefined);
      setReviews(result.reviews);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "خواندن دیدگاه‌ها ناموفق بود.");
    }
  }, [status]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- بارگذاری اولیهٔ داده‌ها پس از نصب
    void load();
  }, [load]);

  const act = async (review: AdminReview, action: () => Promise<unknown>, successText: string) => {
    try {
      await action();
      toast.push("success", successText);
      await load();
    } catch (cause) {
      toast.push("error", cause instanceof Error ? cause.message : "عملیات ناموفق بود.");
    }
  };

  return (
    <>
      <SectionHeader eyebrow="تجربهٔ مشتری" title="دیدگاه‌ها" />
      <div className="admin-toolbar">
        <label className="admin-search">
          پالایش وضعیت
          <select value={status} onChange={(event) => setStatus(event.target.value)}>
            {filters.map((filter) => (
              <option key={filter.value} value={filter.value}>{filter.label}</option>
            ))}
          </select>
        </label>
        {reviews && <span>{toFaDigits(reviews.length)} دیدگاه</span>}
      </div>

      {error ? (
        <ErrorState message={error} onRetry={() => void load()} />
      ) : !reviews ? (
        <LoadingState />
      ) : reviews.length === 0 ? (
        <EmptyState title="دیدگاهی با این وضعیت وجود ندارد." hint="دیدگاه‌های تازهٔ مشتریان ابتدا با وضعیت «در انتظار بررسی» اینجا می‌آیند." />
      ) : (
        <ul className="admin-review-list">
          {reviews.map((review) => (
            <li key={review.id} className="admin-review-card">
              <div className="admin-review-head">
                <strong>{review.customer_name}</strong>
                <span className="admin-review-rating" aria-label={`امتیاز ${review.rating} از ۵`}>
                  {"★".repeat(review.rating)}{"☆".repeat(5 - review.rating)}
                </span>
                <StatusPill value={review.status} label={reviewStatusLabels[review.status] ?? review.status} />
                <small>{formatDateFa(review.date_created)}</small>
              </div>
              <p className="admin-review-body">
                {review.title_fa && <strong>{review.title_fa} — </strong>}
                {review.body_fa ?? "—"}
              </p>
              <div className="admin-row-actions">
                {review.product_slug && (
                  <Link className="admin-text-button" href={`/product/${review.product_slug}`}>
                    {review.product_name ?? "مشاهدهٔ محصول"}
                  </Link>
                )}
                {review.status !== "published" && (
                  <button className="admin-text-button" type="button" onClick={() => void act(review, () => setReviewStatus(review.id, "published"), "دیدگاه تأیید و منتشر شد.")}>
                    تأیید
                  </button>
                )}
                {review.status !== "rejected" && (
                  <button className="admin-text-button" type="button" onClick={() => void act(review, () => setReviewStatus(review.id, "rejected"), "دیدگاه رد شد.")}>
                    رد
                  </button>
                )}
                <ConfirmButton
                  label="حذف"
                  confirmLabel="بله، حذف شود"
                  message={`دیدگاه ${review.customer_name} حذف شود؟`}
                  onConfirm={() => void act(review, () => deleteReview(review.id), "دیدگاه حذف شد.")}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
