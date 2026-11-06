"use client";

import { Suspense, use, useEffect, useState } from "react";
import Link from "next/link";
import { ErrorState, LoadingState, SectionHeader, StatusPill } from "@/components/admin/ui";
import { customerStatusLabels, formatDateFa, formatToman, toFaDigits } from "@/lib/admin/labels";
import { getCustomer } from "@/services/admin";
import type { AdminCustomerProfile } from "@/types/admin";

export default function AdminCustomerDetailPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<LoadingState />}>
      <CustomerDetailInner params={params} />
    </Suspense>
  );
}

function CustomerDetailInner({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [customer, setCustomer] = useState<AdminCustomerProfile | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    getCustomer(id)
      .then((result) => {
        if (!cancelled) setCustomer(result);
      })
      .catch((cause: unknown) => {
        if (!cancelled) setError(cause instanceof Error ? cause.message : "خواندن پروفایل مشتری ناموفق بود.");
      });
    return () => {
      cancelled = true;
    };
  }, [id, reloadKey]);

  if (error) {
    return (
      <>
        <SectionHeader eyebrow="مشتریان / پروفایل" title="پروفایل مشتری" />
        <ErrorState message={error} onRetry={() => setReloadKey((key) => key + 1)} />
      </>
    );
  }
  if (!customer) {
    return (
      <>
        <SectionHeader eyebrow="مشتریان / پروفایل" title="پروفایل مشتری" />
        <LoadingState />
      </>
    );
  }

  const name = [customer.first_name, customer.last_name].filter(Boolean).join(" ") || "بدون نام";

  return (
    <>
      <SectionHeader eyebrow="مشتریان / پروفایل" title={name} />
      <div className="admin-edit-meta">
        <StatusPill value={customer.status} label={customerStatusLabels[customer.status] ?? customer.status} />
        <span>عضویت: {formatDateFa(customer.date_created)}</span>
        <Link href="/admin/customers" className="admin-text-button">همهٔ مشتریان</Link>
      </div>

      <div className="admin-order-grid">
        <section className="admin-panel">
          <div className="admin-panel-heading">
            <div>
              <span className="admin-eyebrow">تماس</span>
              <h3>اطلاعات تماس</h3>
            </div>
          </div>
          <div className="detail-line"><span>تلفن</span><strong dir="ltr">{customer.phone || "—"}</strong></div>
          <div className="detail-line">
            <span>ایمیل</span>
            <strong dir="ltr">{customer.email ?? (customer.email === null && customer.userId ? "نام برای نقش شما پنهان است" : "—")}</strong>
          </div>
          <div className="detail-line"><span>تعداد سفارش‌ها</span><strong>{toFaDigits(customer.ordersCount)} سفارش</strong></div>
          <div className="detail-line"><span>مجموع خرید</span><strong>{formatToman(customer.totalSpent)}</strong></div>
        </section>

        <section className="admin-panel">
          <div className="admin-panel-heading">
            <div>
              <span className="admin-eyebrow">تحویل</span>
              <h3>نشانی‌های ثبت‌شده</h3>
            </div>
          </div>
          {customer.addresses.length === 0 ? (
            <p className="admin-muted-note">نشانی‌ای ثبت نشده است.</p>
          ) : (
            <ul className="admin-address-list">
              {customer.addresses.map((address) => (
                <li key={address.id}>
                  <strong>{address.recipient_name}</strong>
                  <small dir="ltr">{address.phone}</small>
                  <p>
                    {address.city} — {address.address_line1}
                  </p>
                  <small>کد پستی: {address.postal_code}</small>
                  {address.is_default && <span className="status-pill status-active">نشانی پیش‌فرض</span>}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
