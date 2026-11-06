"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { EmptyState, ErrorState, LoadingState, SectionHeader, StatusPill } from "@/components/admin/ui";
import { customerStatusLabels, formatDateFa, toFaDigits } from "@/lib/admin/labels";
import { listCustomers } from "@/services/admin";
import type { AdminCustomerProfile } from "@/types/admin";

export default function AdminCustomersPage() {
  const [customers, setCustomers] = useState<AdminCustomerProfile[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  const load = useCallback(async () => {
    try {
      const result = await listCustomers(query);
      setCustomers(result.customers);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "خواندن مشتریان ناموفق بود.");
    }
  }, [query]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- بارگذاری اولیهٔ داده‌ها پس از نصب
    void load();
  }, [load]);

  return (
    <>
      <SectionHeader eyebrow="رابطه با مشتری" title="مشتریان" />
      <div className="admin-toolbar">
        <label className="admin-search">
          جست‌وجوی مشتری
          <input
            value={query}
            placeholder="نام، نام خانوادگی یا شماره تماس"
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        {customers && <span>{toFaDigits(customers.length)} مشتری</span>}
      </div>

      {error ? (
        <ErrorState message={error} onRetry={() => void load()} />
      ) : !customers ? (
        <LoadingState />
      ) : customers.length === 0 ? (
        <EmptyState title="مشتری‌ای پیدا نشد." hint="مشتریان پس از ثبت‌نام در فروشگاه اینجا دیده می‌شوند." />
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>مشتری</th>
                <th>تلفن</th>
                <th>وضعیت حساب</th>
                <th>عضویت</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {customers.map((customer) => (
                <tr key={customer.id}>
                  <td>
                    <span className="admin-product-name">
                      <strong>{[customer.first_name, customer.last_name].filter(Boolean).join(" ") || "بدون نام"}</strong>
                      {customer.email && <small dir="ltr">{customer.email}</small>}
                    </span>
                  </td>
                  <td dir="ltr">{customer.phone || "—"}</td>
                  <td><StatusPill value={customer.status} label={customerStatusLabels[customer.status] ?? customer.status} /></td>
                  <td>{formatDateFa(customer.date_created)}</td>
                  <td><Link className="admin-text-button" href={`/admin/customers/${customer.id}`}>پروفایل</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="admin-muted-note">
        مجموع خرید و سفارش‌های هر مشتری در صفحهٔ پروفایل او نمایش داده می‌شود. اطلاعات محرمانهٔ حساب (مثل رمز عبور) هرگز نمایش داده نمی‌شود.
      </p>
    </>
  );
}
