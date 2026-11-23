"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { formatPrice, toPersianDigits } from "@/utils/format";
import { stageLabels, type OrderStage } from "@/lib/orders/lifecycle";

type OrderRow = {
  id: number;
  order_number: string;
  status: string;
  stage: OrderStage;
  status_message: string;
  total: string;
  date_created: string;
  payment_url: string | null;
  can_submit_receipt: boolean;
  tracking: { carrier_name: string; tracking_number: string } | null;
};

type OrderDetail = OrderRow & {
  subtotal?: string;
  discount_total?: string;
  shipping_total?: string;
  payment_status?: string;
  fulfillment_status?: string;
  shipping_address?: {
    recipient_name: string;
    phone: string;
    province: string | null;
    city: string;
    address_line1: string;
    address_line2: string | null;
    postal_code: string;
  } | null;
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
  rejection_reason: string | null;
  receipt_url: string | null;
};

type ShipmentRow = {
  id: number;
  carrier_name: string;
  tracking_number: string;
  status: string;
  shipped_at: string | null;
};

const paymentStatusLabels: Record<string, string> = {
  awaiting_payment: "در انتظار پرداخت",
  receipt_submitted: "در انتظار بررسی",
  approved: "تأیید شده",
  rejected: "رد شده",
  cancelled: "لغو شده",
};

const fulfillmentStatusLabels: Record<string, string> = {
  awaiting_payment: "در انتظار پرداخت",
  preparing: "در حال آماده‌سازی",
  ready_to_ship: "آمادهٔ ارسال",
  shipped: "ارسال شده",
  delivered: "تحویل شده",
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
                <span className={`order-status status-${order.stage}`}>{stageLabels[order.stage] ?? order.status}</span>
              </div>
              <time>{formatDate(order.date_created)}</time>
              {order.status_message && <p className="order-status-message" role="status">{order.status_message}</p>}
              {order.tracking?.tracking_number && (
                <p className="muted-note">
                  کد رهگیری: <bdi dir="ltr">{order.tracking.tracking_number}</bdi>
                  {order.tracking.carrier_name ? ` — ${order.tracking.carrier_name}` : ""}
                </p>
              )}
              <div className="order-total"><span>مبلغ کل</span><strong>{formatPrice(Number(order.total))}</strong></div>
              <div className="order-card-actions">
                <button className="text-link" type="button" onClick={() => void openDetail(order.id)}>
                  {detail?.id === order.id ? "بستن جزئیات" : "مشاهدهٔ جزئیات"}
                </button>
                {order.payment_url && (
                  <Link className="text-link" href={order.payment_url}>
                    {order.can_submit_receipt ? "پرداخت و ارسال رسید" : "صفحه پرداخت سفارش"}
                  </Link>
                )}
              </div>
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
          <p className="order-status-message" role="status">{detail.status_message}</p>
          {detail.shipping_address && (
            <div className="account-order-address">
              <strong>نشانی تحویل</strong>
              <p>
                {detail.shipping_address.recipient_name} · {detail.shipping_address.phone}
                <br />
                {detail.shipping_address.province ? `${detail.shipping_address.province}، ` : ""}
                {detail.shipping_address.city} — {detail.shipping_address.address_line1}
                <br />
                کد پستی: {toPersianDigits(detail.shipping_address.postal_code)}
              </p>
            </div>
          )}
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

          <div className="detail-line">
            <span>وضعیت پرداخت</span>
            <strong>{paymentStatusLabels[detail.payment_status ?? ""] ?? detail.payment_status ?? "—"}</strong>
          </div>
          <div className="detail-line">
            <span>وضعیت ارسال</span>
            <strong>{fulfillmentStatusLabels[detail.fulfillment_status ?? ""] ?? detail.fulfillment_status ?? "—"}</strong>
          </div>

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
                  {payment.rejection_reason && <> — {payment.rejection_reason}</>}
                </span>
                <span>
                  {paymentStatusLabels[payment.status] ?? payment.status}
                  {payment.receipt_url && (
                    <>
                      {" · "}
                      <a className="text-link" href={payment.receipt_url} target="_blank" rel="noreferrer">مشاهده رسید</a>
                    </>
                  )}
                </span>
              </div>
            ))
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
                  <strong>{shipment.status === "delivered" ? "تحویل شده" : "ارسال شده"}</strong>
                </div>
              ))}
            </>
          )}
        </div>
      )}
    </section>
  );
}