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

type OrderDetail = OrderRow & {
  subtotal?: string;
  discount_total?: string;
  shipping_total?: string;
  items?: {
    id: number;
    product_name_fa: string;
    sku: string;
    quantity: number;
    unit_price: string;
    line_total: string;
  }[];
};

type PaymentRow = {
  id: number;
  status: string;
  amount: string;
  reference_number: string | null;
  submitted_at: string | null;
};

type ShipmentRow = {
  id: number;
  carrier_name: string;
  tracking_number: string;
  status: string;
  shipped_at: string | null;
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

const paymentStatusLabels: Record<string, string> = {
  initiated: "آغاز شده",
  awaiting_review: "در انتظار بررسی فروشگاه",
  approved: "تأیید شده",
  rejected: "رد شده",
  failed: "ناموفق",
  cancelled: "لغو شده",
};

const formatDate = (value: string) => {
  try {
    return new Intl.DateTimeFormat("fa-IR", { dateStyle: "medium" }).format(new Date(value));
  } catch {
    return value;
  }
};

const formatDateTime = (value: string | null) => {
  if (!value) return null;
  try {
    return new Intl.DateTimeFormat("fa-IR", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
  } catch {
    return value;
  }
};

/** سفارش‌های مشتری با جزئیات واقعی: اقلام، وضعیت پرداخت و رهگیری مرسوله. */
export default function OrdersPanel() {
  const [orders, setOrders] = useState<OrderRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [detail, setDetail] = useState<OrderDetail | null>(null);
  const [detailPayments, setDetailPayments] = useState<PaymentRow[]>([]);
  const [detailShipments, setDetailShipments] = useState<ShipmentRow[]>([]);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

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

  const openDetail = async (orderId: number) => {
    if (detail?.id === orderId) {
      setDetail(null);
      return;
    }
    setDetailLoading(true);
    setDetailError(null);
    setDetail(null);
    setDetailPayments([]);
    setDetailShipments([]);
    try {
      const [orderResponse, paymentsResponse, trackingResponse] = await Promise.all([
        fetch(`/api/commerce/orders/${orderId}`, { cache: "no-store" }),
        fetch(`/api/commerce/orders/${orderId}/payments`, { cache: "no-store" }),
        fetch(`/api/commerce/orders/${orderId}/tracking`, { cache: "no-store" }),
      ]);
      if (!orderResponse.ok) throw new Error("جزئیات سفارش خوانده نشد.");
      const orderPayload = await orderResponse.json().catch(() => null);
      setDetail(orderPayload?.data ?? null);
      if (paymentsResponse.ok) {
        const payload = await paymentsResponse.json().catch(() => null);
        setDetailPayments(Array.isArray(payload?.data) ? payload.data : []);
      }
      if (trackingResponse.ok) {
        const payload = await trackingResponse.json().catch(() => null);
        setDetailShipments(Array.isArray(payload?.data) ? payload.data : []);
      }
    } catch {
      setDetailError("خواندن جزئیات سفارش ممکن نشد. بعداً دوباره تلاش کنید.");
    } finally {
      setDetailLoading(false);
    }
  };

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
              <button className="text-link" type="button" onClick={() => void openDetail(order.id)}>
                {detail?.id === order.id ? "بستن جزئیات" : "مشاهدهٔ جزئیات"}
              </button>
            </article>
          ))}
        </div>
      )}
      <p className="demo-note">{toPersianDigits(orders.length)} سفارش</p>

      {detailLoading && <p className="form-message" role="status">در حال خواندن جزئیات سفارش…</p>}
      {detailError && <p className="form-error" role="alert">{detailError}</p>}
      {detail && !detailLoading && (
        <div className="account-order-detail">
          <h3>جزئیات سفارش {detail.order_number}</h3>
          {(detail.items ?? []).length === 0 ? (
            <p className="muted-note">اقلام این سفارش در دسترس نیست.</p>
          ) : (
            <table className="account-order-items">
              <thead>
                <tr>
                  <th>محصول</th>
                  <th>تعداد</th>
                  <th>قیمت واحد</th>
                  <th>جمع</th>
                </tr>
              </thead>
              <tbody>
                {detail.items?.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <strong>{item.product_name_fa}</strong>
                      <small className="muted-note" dir="ltr"> {item.sku}</small>
                    </td>
                    <td>{toPersianDigits(item.quantity)}</td>
                    <td>{formatPrice(Number(item.unit_price))}</td>
                    <td>{formatPrice(Number(item.line_total))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <div className="detail-line"><span>جمع اقلام</span><strong>{formatPrice(Number(detail.subtotal ?? 0))}</strong></div>
          <div className="detail-line"><span>تخفیف</span><strong>{formatPrice(Number(detail.discount_total ?? 0))}</strong></div>
          <div className="detail-line"><span>ارسال</span><strong>{formatPrice(Number(detail.shipping_total ?? 0))}</strong></div>
          <div className="detail-line"><span>مبلغ کل</span><strong>{formatPrice(Number(detail.total))}</strong></div>

          <h3>پرداخت</h3>
          {detailPayments.length === 0 ? (
            <p className="muted-note">برای این سفارش پرداختی ثبت نشده است.</p>
          ) : (
            detailPayments.map((payment) => (
              <div className="detail-line" key={payment.id}>
                <span>
                  {formatPrice(Number(payment.amount))}
                  {payment.reference_number && <> — پیگیری: <bdi dir="ltr">{payment.reference_number}</bdi></>}
                  {formatDateTime(payment.submitted_at) && <> — {formatDateTime(payment.submitted_at)}</>}
                </span>
                <strong>{paymentStatusLabels[payment.status] ?? payment.status}</strong>
              </div>
            ))
          )}
          {detailPayments.some((payment) => payment.status === "rejected") && (
            <p className="muted-note">
              اگر پرداخت رد شده باشد، دلیل آن در پیام فروشگاه برای شما ارسال می‌شود؛ می‌توانید رسید تازه‌ای ثبت کنید.
            </p>
          )}

          {detailShipments.length > 0 && (
            <>
              <h3>رهگیری ارسال</h3>
              {detailShipments.map((shipment) => (
                <div className="detail-line" key={shipment.id}>
                  <span>
                    {shipment.carrier_name} — <bdi dir="ltr">{shipment.tracking_number}</bdi>
                    {shipment.shipped_at && <> — {formatDateTime(shipment.shipped_at)}</>}
                  </span>
                </div>
              ))}
            </>
          )}
        </div>
      )}
    </section>
  );
}
