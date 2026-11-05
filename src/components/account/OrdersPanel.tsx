"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { formatPrice, toPersianDigits } from "@/utils/format";

type OrderRow = {
  id: number;
  order_number: string;
  status: string;
  total: string;
  date_created: string;
};

const statusLabels: Record<string, string> = {
  pending_payment: "در انتظار پرداخت",
  payment_review: "در بررسی پرداخت",
  paid: "پرداخت شده",
  processing: "در حال آماده‌سازی",
  shipped: "ارسال شده",
  delivered: "تحویل شده",
  cancelled: "لغو شده",
  refunded: "بازپرداخت شده",
};

const formatDate = (value: string) => {
  try {
    return new Intl.DateTimeFormat("fa-IR", { dateStyle: "medium" }).format(new Date(value));
  } catch {
    return value;
  }
};

export default function OrdersPanel() {
  const [orders, setOrders] = useState<OrderRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      const response = await fetch("/api/commerce/orders", { cache: "no-store" }).catch(() => null);
      if (cancelled) return;
      if (response?.ok) {
        const payload = await response.json().catch(() => null);
        setOrders(Array.isArray(payload?.data) ? payload.data : []);
      } else {
        setError("خواندن سفارش‌ها ممکن نشد. صفحه را دوباره بارگذاری کنید.");
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  if (error) return <p className="form-error" role="alert">{error}</p>;
  if (orders === null) return <p className="form-message" role="status">در حال خواندن سفارش‌ها…</p>;

  return (
    <section className="account-panel" aria-label="سفارش‌ها">
      <h2>سفارش‌ها</h2>
      {orders.length === 0 ? (
        <p className="muted-note">هنوز سفارشی ثبت نشده است. <Link href="/products">شروع خرید</Link></p>
      ) : (
        <div className="orders-list">
          {orders.map((order) => (
            <article className="order-card" key={order.id}>
              <div className="order-topline">
                <strong>{order.order_number}</strong>
                <span className={`order-status status-${order.status}`}>{statusLabels[order.status] ?? order.status}</span>
              </div>
              <time>{formatDate(order.date_created)}</time>
              <div className="order-total"><span>مبلغ کل</span><strong>{formatPrice(Number(order.total))}</strong></div>
            </article>
          ))}
        </div>
      )}
      <p className="demo-note">تعداد آیتم‌ها در صفحه جزئیات سفارش نمایش داده می‌شود. {orders.length > 0 && `(${toPersianDigits(orders.length)} سفارش)`}</p>
    </section>
  );
}
