"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { EmptyState, ErrorState, LoadingState, SectionHeader, StatusPill, useAdminToast } from "@/components/admin/ui";
import { formatDateFaFull, formatToman, orderStatusLabels, toFaDigits } from "@/lib/admin/labels";
import { stageLabels, type OrderStage } from "@/lib/orders/lifecycle";
import { getPaymentQueue, listOrders, reviewPayment } from "@/services/admin";
import type { AdminOrder, AdminPaymentQueueItem } from "@/types/admin";

const statusFilters = [
  { value: "", label: "همه" },
  { value: "payment_review", label: "در بررسی پرداخت" },
  { value: "pending_payment", label: "در انتظار پرداخت" },
  { value: "paid", label: "پرداخت شده" },
  { value: "processing", label: "در حال آماده‌سازی" },
  { value: "shipped", label: "ارسال شده" },
  { value: "delivered", label: "تحویل شده" },
  { value: "cancelled", label: "لغو شده" },
  { value: "refunded", label: "بازپرداخت شده" },
];

/** صف پرداخت‌های کارت‌به‌کارت نیازمند تصمیم مالک/مدیر. */
function PaymentQueue({ onDecided }: { onDecided: () => void }) {
  const toast = useAdminToast();
  const [queue, setQueue] = useState<AdminPaymentQueueItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [processingId, setProcessingId] = useState<number | null>(null);
  const [rejectingId, setRejectingId] = useState<number | null>(null);
  const [rejectReason, setRejectReason] = useState("");

  const load = useCallback(async () => {
    try {
      const response = await getPaymentQueue();
      setQueue(Array.isArray(response.data) ? response.data : []);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "خواندن صف بررسی پرداخت ناموفق بود.");
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- بارگذاری اولیهٔ داده‌ها پس از نصب
    void load();
  }, [load]);

  const decide = async (paymentId: number, decision: "approve" | "reject") => {
    setProcessingId(paymentId);
    try {
      await reviewPayment(paymentId, decision, decision === "reject" ? rejectReason.trim() : undefined);
      toast.push(
        "success",
        decision === "approve"
          ? "پرداخت تأیید شد و سفارش «پرداخت‌شده» علامت خورد."
          : "پرداخت رد شد و سفارش به وضعیت پیش از پرداخت برگشت.",
      );
      setRejectingId(null);
      setRejectReason("");
      await load();
      onDecided();
    } catch (cause) {
      toast.push("error", cause instanceof Error ? cause.message : "ثبت تصمیم ناموفق بود.");
    } finally {
      setProcessingId(null);
    }
  };

  if (error) return <ErrorState message={error} onRetry={() => void load()} />;
  if (!queue) return <LoadingState label="در حال خواندن صف پرداخت…" />;
  if (queue.length === 0) {
    return <p className="admin-muted-note">پرداخت کارت‌به‌کارتِ در انتظار بررسی وجود ندارد.</p>;
  }

  return (
    <ul className="admin-payment-queue">
      {queue.map((item) => (
        <li key={item.id}>
          <div className="admin-payment-queue-info">
            <Link href={`/admin/orders/${item.order_id}`}><strong dir="ltr">{item.order_number}</strong></Link>
            <span>{formatToman(item.amount)}</span>
            {item.reference_number && <small dir="ltr">شمارهٔ پیگیری: {item.reference_number}</small>}
            {item.submitted_at && <small>{formatDateFaFull(item.submitted_at)}</small>}
          </div>
          {rejectingId === item.id ? (
            <div className="admin-payment-reject">
              <input
                value={rejectReason}
                placeholder="دلیل رد پرداخت (نمایش به مشتری)"
                onChange={(event) => setRejectReason(event.target.value)}
              />
              <button
                className="admin-text-button danger"
                type="button"
                disabled={!rejectReason.trim() || processingId !== null}
                onClick={() => void decide(item.id, "reject")}
              >
                ثبت رد
              </button>
              <button className="admin-text-button" type="button" onClick={() => setRejectingId(null)}>انصراف</button>
            </div>
          ) : (
            <div className="admin-row-actions">
              <button className="admin-text-button danger" type="button" onClick={() => setRejectingId(item.id)}>رد پرداخت</button>
              <button
                className="admin-text-button"
                type="button"
                disabled={processingId !== null}
                onClick={() => {
                  if (window.confirm(`تأیید پرداخت سفارش ${item.order_number} به مبلغ ${formatToman(item.amount)}؟ این عمل سفارش را «پرداخت‌شده» می‌کند.`)) {
                    void decide(item.id, "approve");
                  }
                }}
              >
                تأیید پرداخت
              </button>
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}

function OrdersInner() {
  const searchParams = useSearchParams();
  const [orders, setOrders] = useState<AdminOrder[] | null>(null);
  const [total, setTotal] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState(searchParams.get("status") ?? "");
  const [page, setPage] = useState(1);
  const [decisionCounter, setDecisionCounter] = useState(0);

  const load = useCallback(async () => {
    void decisionCounter; // شمارندهٔ تصمیم‌های صف، بارگذاری مجدد فهرست سفارش‌ها را فعال می‌کند
    try {
      const result = await listOrders({ page, perPage: 20, status });
      setOrders(result.orders);
      setTotal(result.total);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "خواندن سفارش‌ها ناموفق بود.");
    }
  }, [page, status, decisionCounter]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- بارگذاری اولیهٔ داده‌ها پس از نصب
    void load();
  }, [load]);

  return (
    <>
      <SectionHeader eyebrow="فروش / عملیات" title="سفارش‌ها" />
      <section className="admin-panel admin-payments-panel">
        <div className="admin-panel-heading">
          <div>
            <span className="admin-eyebrow">پرداخت کارت‌به‌کارت</span>
            <h3>در انتظار بررسی پرداخت</h3>
          </div>
          <button className="admin-text-button" type="button" onClick={() => void load()}>به‌روزرسانی</button>
        </div>
        <PaymentQueue onDecided={() => setDecisionCounter((value) => value + 1)} />
      </section>

      <div className="admin-toolbar">
        <label className="admin-search">
          پالایش وضعیت
          <select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }}>
            {statusFilters.map((filter) => (
              <option key={filter.value} value={filter.value}>{filter.label}</option>
            ))}
          </select>
        </label>
        <span>{toFaDigits(total)} سفارش</span>
      </div>

      {error ? (
        <ErrorState message={error} onRetry={() => void load()} />
      ) : !orders ? (
        <LoadingState />
      ) : orders.length === 0 ? (
        <EmptyState title="سفارشی با این وضعیت پیدا نشد." hint="با تغییر پالایش یا گذر زمان، سفارش‌های تازه اینجا دیده می‌شوند." />
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>شماره سفارش</th>
                <th>مشتری</th>
                <th>مبلغ</th>
                <th>وضعیت</th>
                <th>تاریخ ثبت</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order.id}>
                  <td><strong dir="ltr">{order.order_number}</strong></td>
                  <td>{order.customer?.name ?? "—"}</td>
                  <td>{formatToman(order.total)}</td>
                  <td>
                    <StatusPill
                      value={order.stage ?? order.status}
                      label={
                        order.stage
                          ? stageLabels[order.stage as OrderStage] ?? order.status
                          : orderStatusLabels[order.status] ?? order.status
                      }
                    />
                    {order.payment_status === "receipt_submitted" && <small className="table-subline">در انتظار بررسی رسید</small>}
                  </td>
                  <td>{formatDateFaFull(order.date_created)}</td>
                  <td><Link className="admin-text-button" href={`/admin/orders/${order.id}`}>جزئیات</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {total > 20 && (
        <nav className="admin-pagination" aria-label="صفحه‌بندی سفارش‌ها">
          <button type="button" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>قبلی</button>
          <span>صفحه {toFaDigits(page)}</span>
          <button type="button" disabled={page * 20 >= total} onClick={() => setPage((value) => value + 1)}>بعدی</button>
        </nav>
      )}
      <p className="admin-muted-note">
        تأیید پرداخت فقط پس از بررسی رسید کارت‌به‌کارت و با دکمهٔ «تأیید پرداخت» انجام می‌شود؛ آپلود تصویر به‌تنهایی سفارش را پرداخت‌شده نمی‌کند.
      </p>
    </>
  );
}

export default function AdminOrdersPage() {
  return (
    <Suspense fallback={<LoadingState />}>
      <OrdersInner />
    </Suspense>
  );
}
