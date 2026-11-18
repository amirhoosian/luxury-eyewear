"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { getDashboard } from "@/services/admin";
import { formatDateFa, formatToman, orderStatusLabels, toFaDigits } from "@/lib/admin/labels";
import { EmptyState, ErrorState, LoadingState, SectionHeader, StatusPill } from "@/components/admin/ui";
import type { DashboardData } from "@/types/admin";

export default function AdminDashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setData(await getDashboard());
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "خواندن آمار فروشگاه ناموفق بود.");
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- بارگذاری اولیهٔ داده‌ها پس از نصب
    void load();
  }, [load]);

  if (error) return <ErrorState message={error} onRetry={() => void load()} />;
  if (!data) return <LoadingState label="در حال آماده‌سازی داشبورد…" />;

  const trend = data.salesTrend ?? [];
  const trendMax = Math.max(...trend.map((point) => point.revenue), 1);
  const outOfStock = data.outOfStockProducts ?? [];

  const pendingPayments = data.summary?.payments_awaiting_review ?? 0;
  const pendingReviewOrders = data.summary?.orders_by_status?.payment_review ?? 0;
  const pendingPaymentOrders = data.summary?.orders_by_status?.pending_payment ?? 0;

  return (
    <>
      <SectionHeader eyebrow="مرکز کنترل / ONYX SHOP" title="داشبورد فروشگاه" />
      <div className="admin-stats">
        <article className="admin-stat">
          <span>فروش امروز</span>
          <strong>{formatToman(data.todayRevenue ?? "0")}</strong>
          <small>{toFaDigits(data.todayOrders)} سفارش امروز</small>
        </article>
        <article className="admin-stat">
          <span>فروش این ماه</span>
          <strong>{formatToman(data.monthRevenue ?? data.totalRevenue)}</strong>
          <small>از ابتدای ماه جاری</small>
        </article>
        <article className="admin-stat">
          <span>فروش کل</span>
          <strong>{formatToman(data.totalRevenue)}</strong>
          <small>سفارش‌های پرداخت‌شده و بعد از آن</small>
        </article>
        <article className="admin-stat">
          <span>میانگین ارزش سفارش</span>
          <strong>{formatToman(data.averageOrderValue ?? "0")}</strong>
          <small>به ازای هر سفارش پرداخت‌شده</small>
        </article>
        <article className="admin-stat">
          <span>سفارش‌های در انتظار</span>
          <strong>{toFaDigits(data.pendingOrders ?? 0)}</strong>
          <small>نیازمند پیگیری</small>
        </article>
        <article className="admin-stat">
          <span>مشتریان جدید</span>
          <strong>{toFaDigits(data.newCustomers ?? 0)}</strong>
          <small>در ۳۰ روز گذشته</small>
        </article>
      </div>

      {trend.length > 0 && (
        <section className="admin-panel admin-chart-panel">
          <div className="admin-panel-heading">
            <div>
              <span className="admin-eyebrow">روند فروش</span>
              <h3>فروش ۱۴ روز اخیر</h3>
            </div>
          </div>
          <div className="admin-chart" role="img" aria-label="نمودار فروش ۱۴ روز اخیر">
            {trend.map((point) => (
              <div
                key={point.date}
                className="admin-chart-col"
                title={`${point.label}: ${formatToman(String(point.revenue))}`}
              >
                <span className="admin-chart-bar" style={{ height: `${Math.max(4, Math.round((point.revenue / trendMax) * 100))}%` }} />
                <span className="admin-chart-label">{point.label}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {(outOfStock.length > 0 || (data.messagesUnanswered ?? 0) > 0 || (data.announcementsActive ?? 0) > 0) && (
        <div className="admin-alerts">
          {outOfStock.length > 0 && (
            <div className="admin-alert is-danger">
              <strong>{toFaDigits(outOfStock.length)} محصول ناموجود</strong>
              <span>{outOfStock.slice(0, 3).map((product) => product.name_fa).join("، ")}</span>
            </div>
          )}
          {(data.messagesUnanswered ?? 0) > 0 && (
            <div className="admin-alert is-warning">
              <strong>{toFaDigits(data.messagesUnanswered ?? 0)} پیام بی‌پاسخ</strong>
              <Link href="/admin/messages">مشاهده در صندوق پشتیبانی</Link>
            </div>
          )}
          {(data.announcementsActive ?? 0) > 0 && (
            <div className="admin-alert is-info">
              <strong>{toFaDigits(data.announcementsActive ?? 0)} اعلان فعال</strong>
              <span>در فروشگاه نمایش داده می‌شود.</span>
            </div>
          )}
        </div>
      )}

      <div className="admin-overview-grid">
        <section className="admin-panel">
          <div className="admin-panel-heading">
            <div>
              <span className="admin-eyebrow">فروش</span>
              <h3>آخرین سفارش‌ها</h3>
            </div>
            <Link className="admin-text-button" href="/admin/orders">
              همهٔ سفارش‌ها
            </Link>
          </div>
          {data.recentOrders.length === 0 ? (
            <EmptyState title="هنوز سفارشی ثبت نشده است." hint="سفارش‌ها پس از خرید مشتریان اینجا دیده می‌شوند." />
          ) : (
            <div className="admin-table-wrap admin-table-plain">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>شماره</th>
                    <th>مشتری</th>
                    <th>مبلغ</th>
                    <th>وضعیت</th>
                    <th>تاریخ</th>
                  </tr>
                </thead>
                <tbody>
                  {data.recentOrders.map((order) => (
                    <tr key={order.id}>
                      <td>
                        <Link href={`/admin/orders/${order.id}`}>
                          <strong>{order.order_number}</strong>
                        </Link>
                      </td>
                      <td>{order.customer?.name ?? "—"}</td>
                      <td>{formatToman(order.total)}</td>
                      <td>
                        <StatusPill value={order.status} label={orderStatusLabels[order.status] ?? order.status} />
                      </td>
                      <td>{formatDateFa(order.date_created)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <div className="admin-overview-side">
          <section className="admin-panel">
            <div className="admin-panel-heading">
              <div>
                <span className="admin-eyebrow">نیازمند اقدام</span>
                <h3>کارهای در انتظار</h3>
              </div>
            </div>
            <ul className="admin-action-list">
              <li>
                <span>بررسی پرداخت‌های کارت‌به‌کارت</span>
                <Link href="/admin/orders?tab=payments">
                  {toFaDigits(pendingPayments)} مورد
                </Link>
              </li>
              <li>
                <span>سفارش‌های در انتظار پرداخت</span>
                <Link href="/admin/orders?status=pending_payment">{toFaDigits(pendingPaymentOrders)} مورد</Link>
              </li>
              <li>
                <span>سفارش‌های در بررسی پرداخت</span>
                <Link href="/admin/orders?status=payment_review">{toFaDigits(pendingReviewOrders)} مورد</Link>
              </li>
            </ul>
          </section>
          <section className="admin-panel">
            <div className="admin-panel-heading">
              <div>
                <span className="admin-eyebrow">انبار</span>
                <h3>کم‌موجودها</h3>
              </div>
              <Link className="admin-text-button" href="/admin/products">
                مدیریت محصولات
              </Link>
            </div>
            {data.lowStockProducts.length === 0 ? (
              <p className="admin-muted-note">همهٔ محصولات موجودی کافی دارند.</p>
            ) : (
              <ul className="admin-action-list">
                {data.lowStockProducts.map((product) => (
                  <li key={product.id}>
                    <Link href={`/admin/products/${product.id}`}>{product.name_fa}</Link>
                    <span>{toFaDigits(product.stock_quantity)} عدد</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>

      <div className="admin-overview-grid admin-overview-grid-bottom">
        <section className="admin-panel">
          <div className="admin-panel-heading">
            <div>
              <span className="admin-eyebrow">فروش</span>
              <h3>پرفروش‌ترین محصولات</h3>
            </div>
          </div>
          {data.bestSelling.length === 0 ? (
            <EmptyState title="دادهٔ فروش موجود نیست." hint="با ثبت نخستین سفارش‌ها، پرفروش‌ها محاسبه می‌شوند." />
          ) : (
            <ul className="admin-action-list">
              {data.bestSelling.map((product, index) => (
                <li key={product.id}>
                  <span>
                    {toFaDigits(index + 1)}. {product.name_fa}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="admin-panel">
          <div className="admin-panel-heading">
            <div>
              <span className="admin-eyebrow">مشتریان</span>
              <h3>تازه‌ترین عضویت‌ها</h3>
            </div>
            <Link className="admin-text-button" href="/admin/customers">
              همهٔ مشتریان
            </Link>
          </div>
          {data.recentCustomers.length === 0 ? (
            <EmptyState title="هنوز مشتری ثبت‌نام نکرده است." />
          ) : (
            <ul className="admin-action-list">
              {data.recentCustomers.map((customer) => (
                <li key={customer.id}>
                  <span>{[customer.first_name, customer.last_name].filter(Boolean).join(" ") || "بدون نام"}</span>
                  <span>{formatDateFa(customer.date_created)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
