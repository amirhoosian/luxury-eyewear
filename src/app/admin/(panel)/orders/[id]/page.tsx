"use client";

import { Suspense, use, useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { ConfirmButton, ErrorState, LoadingState, SectionHeader, StatusPill, useAdminToast } from "@/components/admin/ui";
import {
  allowedOrderTransitions,
  formatDateFaFull,
  formatToman,
  orderStatusLabels,
  orderTransitionLabels,
  paymentStatusLabels,
  toFaDigits,
} from "@/lib/admin/labels";
import {
  allowedStageTransitions,
  stageLabels,
  type OrderStage,
} from "@/lib/orders/lifecycle";
import { createShipment, getOrder, reviewPayment, transitionOrder } from "@/services/admin";
import type { AdminOrder } from "@/types/admin";

export default function AdminOrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<LoadingState />}>
      <OrderDetailInner params={params} />
    </Suspense>
  );
}

const historyLabels: Record<string, string> = {
  order: "ثبت سفارش",
  payment: "بررسی پرداخت",
  fulfillment: "تغییر وضعیت سفارش",
  shipment: "ثبت ارسال",
  tracking_updated: "به‌روزرسانی رهگیری",
};

const fulfillmentLabels: Record<string, string> = {
  awaiting_payment: "در انتظار پرداخت",
  preparing: "در حال آماده‌سازی",
  ready_to_ship: "آمادهٔ ارسال",
  shipped: "ارسال شده",
  delivered: "تحویل شده",
  cancelled: "لغو شده",
};

function OrderDetailInner({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const toast = useAdminToast();
  const [order, setOrder] = useState<AdminOrder | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [carrier, setCarrier] = useState("");
  const [tracking, setTracking] = useState("");
  const [isShipping, setIsShipping] = useState(false);
  const [isReviewing, setIsReviewing] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const [rejectReason, setRejectReason] = useState("");

  const load = useCallback(async () => {
    try {
      setOrder(await getOrder(id));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "خواندن سفارش ناموفق بود.");
    }
  }, [id]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- بارگذاری اولیهٔ داده‌ها پس از نصب
    void load();
  }, [load]);

  const doTransition = async (status: string) => {
    setIsTransitioning(true);
    try {
      await transitionOrder(id, status);
      toast.push("success", "وضعیت سفارش به‌روزرسانی شد.");
      await load();
    } catch (cause) {
      toast.push("error", cause instanceof Error ? cause.message : "تغییر وضعیت ناموفق بود.");
    } finally {
      setIsTransitioning(false);
    }
  };

  const decidePayment = async (decision: "approve" | "reject") => {
    if (!order) return;
    if (decision === "reject" && !rejectReason.trim()) {
      toast.push("error", "برای رد پرداخت، ذکر دلیل الزامی است.");
      return;
    }
    setIsReviewing(true);
    try {
      await reviewPayment(order.id, decision, decision === "reject" ? rejectReason.trim() : undefined);
      toast.push(
        "success",
        decision === "approve"
          ? "پرداخت تأیید شد و سفارش وارد مرحله آماده‌سازی شد."
          : "پرداخت رد شد و سفارش به وضعیت پیش از پرداخت برگشت.",
      );
      setRejecting(false);
      setRejectReason("");
      await load();
    } catch (cause) {
      toast.push("error", cause instanceof Error ? cause.message : "ثبت تصمیم ناموفق بود.");
    } finally {
      setIsReviewing(false);
    }
  };

  const submitShipment = async (event: FormEvent) => {
    event.preventDefault();
    if (!carrier.trim() || !tracking.trim()) {
      toast.push("error", "نام شرکت حمل و شمارهٔ رهگیری الزامی است.");
      return;
    }
    setIsShipping(true);
    try {
      await createShipment(id, { carrier_name: carrier.trim(), tracking_number: tracking.trim() });
      toast.push("success", "مرسوله ثبت شد و وضعیت ارسال به‌روزرسانی شد.");
      setCarrier("");
      setTracking("");
      await load();
    } catch (cause) {
      toast.push("error", cause instanceof Error ? cause.message : "ثبت مرسوله ناموفق بود.");
    } finally {
      setIsShipping(false);
    }
  };

  if (error) {
    return (
      <>
        <SectionHeader eyebrow="فروش / جزئیات سفارش" title="جزئیات سفارش" />
        <ErrorState message={error} onRetry={() => void load()} />
      </>
    );
  }
  if (!order) {
    return (
      <>
        <SectionHeader eyebrow="فروش / جزئیات سفارش" title="جزئیات سفارش" />
        <LoadingState />
      </>
    );
  }

  const address = order.shipping_address_snapshot;
  const isWooFlow = Boolean(order.payment_status || order.fulfillment_status);
  const stage = (order.stage ?? order.status) as OrderStage;
  const allowed = isWooFlow ? allowedStageTransitions(stage) : allowedOrderTransitions[order.status] ?? [];
  const statusLabel = (value: string) =>
    isWooFlow ? stageLabels[value as OrderStage] ?? orderStatusLabels[value] ?? value : orderStatusLabels[value] ?? value;
  const canShip = isWooFlow
    ? ["preparing", "ready_to_ship", "shipped"].includes(stage)
    : order.status === "processing";

  return (
    <>
      <SectionHeader eyebrow="فروش / جزئیات سفارش" title={`سفارش ${order.order_number}`} />
      <div className="admin-edit-meta">
        <StatusPill value={stage} label={statusLabel(stage)} />
        {order.payment_status && <span>پرداخت: {paymentStatusLabels[order.payment_status] ?? order.payment_status}</span>}
        {order.fulfillment_status && <span>ارسال: {fulfillmentLabels[order.fulfillment_status] ?? order.fulfillment_status}</span>}
        <span>ثبت: {formatDateFaFull(order.date_created)}</span>
        {order.paid_at && <span>پرداخت: {formatDateFaFull(order.paid_at)}</span>}
        <Link href="/admin/orders" className="admin-text-button">همهٔ سفارش‌ها</Link>
      </div>

      {order.stage_message && <p className="admin-muted-note" role="status">{order.stage_message}</p>}

      <div className="admin-order-grid">
        <section className="admin-panel">
          <div className="admin-panel-heading">
            <div>
              <span className="admin-eyebrow">اقلام</span>
              <h3>محصولات سفارش</h3>
            </div>
          </div>
          <div className="admin-table-wrap admin-table-plain">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>محصول</th>
                  <th>تعداد</th>
                  <th>قیمت واحد</th>
                  <th>جمع</th>
                </tr>
              </thead>
              <tbody>
                {(order.items ?? []).map((item) => (
                  <tr key={item.id}>
                    <td>
                      <strong>{item.product_name_fa || item.product_name_en || item.sku}</strong>
                      <small className="table-subline" dir="ltr">{item.sku}</small>
                    </td>
                    <td>{toFaDigits(item.quantity)}</td>
                    <td>{formatToman(item.unit_price)}</td>
                    <td>{formatToman(item.line_total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="detail-line"><span>جمع اقلام</span><strong>{formatToman(order.subtotal)}</strong></div>
          <div className="detail-line"><span>تخفیف {order.discount_code ? `(${order.discount_code})` : ""}</span><strong>{formatToman(order.discount_total)}</strong></div>
          <div className="detail-line"><span>ارسال {order.shipping_method_name ? `(${order.shipping_method_name})` : ""}</span><strong>{formatToman(order.shipping_total)}</strong></div>
          <div className="detail-line"><span>مبلغ کل</span><strong>{formatToman(order.total)}</strong></div>
        </section>

        <div className="admin-order-side">
          <section className="admin-panel">
            <div className="admin-panel-heading">
              <div>
                <span className="admin-eyebrow">مشتری و تحویل</span>
                <h3>اطلاعات مشتری</h3>
              </div>
            </div>
            <div className="detail-line">
              <span>نام</span>
              <strong>{order.customer?.name ?? "—"}</strong>
            </div>
            <div className="detail-line">
              <span>تلفن</span>
              <strong dir="ltr">{order.customer?.phone ?? "—"}</strong>
            </div>
            {order.customer?.email && (
              <div className="detail-line">
                <span>ایمیل</span>
                <strong dir="ltr">{order.customer.email}</strong>
              </div>
            )}
            {address && (
              <div className="admin-address-box">
                <span className="admin-eyebrow">نشانی تحویل</span>
                <p>
                  {address.recipient_name} · {address.phone}
                  <br />
                  {address.province ? `${address.province}، ` : ""}{address.city}
                  <br />
                  {address.address_line1}
                  {address.address_line2 ? `، ${address.address_line2}` : ""}
                  {address.building_number ? ` — پلاک ${address.building_number}` : ""}
                  {address.unit_number ? `، واحد ${address.unit_number}` : ""}
                  <br />
                  کد پستی: {address.postal_code}
                </p>
                {order.customer_note && (
                  <p className="admin-address-note">
                    <strong>توضیحات تحویل:</strong> {order.customer_note}
                  </p>
                )}
                {order.location && (
                  <div className="admin-address-location">
                    <span>
                      موقعیت تحویل: {order.location.latitude.toFixed(5)}، {order.location.longitude.toFixed(5)}
                    </span>
                    <a
                      href={`https://www.openstreetmap.org/?mlat=${order.location.latitude}&mlon=${order.location.longitude}#map=16/${order.location.latitude}/${order.location.longitude}`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      مشاهده روی نقشه
                    </a>
                  </div>
                )}
              </div>
            )}
          </section>

          <section className="admin-panel">
            <div className="admin-panel-heading">
              <div>
                <span className="admin-eyebrow">پرداخت</span>
                <h3>وضعیت پرداخت</h3>
              </div>
            </div>
            {order.payment_status && (
              <div className="detail-line">
                <span>وضعیت فعلی</span>
                <strong>{paymentStatusLabels[order.payment_status] ?? order.payment_status}</strong>
              </div>
            )}
            {(order.payments ?? []).length === 0 ? (
              <p className="admin-muted-note">هیچ پرداختی برای این سفارش ثبت نشده است.</p>
            ) : (
              <ul className="admin-timeline">
                {order.payments?.map((payment) => (
                  <li key={payment.id}>
                    <StatusPill value={payment.status} label={paymentStatusLabels[payment.status] ?? payment.status} />
                    <span>{formatToman(payment.amount)}</span>
                    {payment.reference_number && <small dir="ltr">پیگیری: {payment.reference_number}</small>}
                    {payment.transfer_date && <small>تاریخ انتقال: {formatDateFaFull(payment.transfer_date)}</small>}
                    {payment.rejection_reason && <small className="admin-timeline-reject">دلیل رد: {payment.rejection_reason}</small>}
                    {payment.receipt_file_id && (
                      <a
                        className="admin-text-button"
                        href={
                          isWooFlow
                            ? `/api/admin/orders/${order.id}/receipt?payment=${encodeURIComponent(payment.receipt_file_id)}`
                            : `/api/assets/${payment.receipt_file_id}`
                        }
                        target="_blank"
                        rel="noreferrer"
                      >
                        مشاهدهٔ رسید پرداخت
                      </a>
                    )}
                    {payment.reviewed_at && <small>بررسی: {formatDateFaFull(payment.reviewed_at)}</small>}
                  </li>
                ))}
              </ul>
            )}

            {stage === "payment_review" && (
              <div className="admin-payment-decision">
                <p className="admin-muted-note">رسید پرداخت ثبت شده و منتظر تصمیم شماست.</p>
                <div className="admin-row-actions">
                  <button
                    className="admin-secondary-button"
                    type="button"
                    disabled={isReviewing}
                    onClick={() => void decidePayment("approve")}
                  >
                    {isReviewing ? "در حال ثبت…" : "تأیید پرداخت"}
                  </button>
                  {!rejecting ? (
                    <button className="admin-text-button danger" type="button" onClick={() => setRejecting(true)}>رد پرداخت</button>
                  ) : (
                    <div className="admin-payment-reject">
                      <input
                        value={rejectReason}
                        placeholder="دلیل رد پرداخت (نمایش به مشتری)"
                        onChange={(event) => setRejectReason(event.target.value)}
                      />
                      <button
                        className="admin-text-button danger"
                        type="button"
                        disabled={!rejectReason.trim() || isReviewing}
                        onClick={() => void decidePayment("reject")}
                      >
                        ثبت رد
                      </button>
                      <button className="admin-text-button" type="button" onClick={() => setRejecting(false)}>انصراف</button>
                    </div>
                  )}
                </div>
              </div>
            )}
          </section>

          <section className="admin-panel">
            <div className="admin-panel-heading">
              <div>
                <span className="admin-eyebrow">ارسال</span>
                <h3>مرسوله‌ها</h3>
              </div>
            </div>
            {(order.shipments ?? []).length === 0 ? (
              <p className="admin-muted-note">مرسوله‌ای ثبت نشده است.</p>
            ) : (
              <ul className="admin-timeline">
                {order.shipments?.map((shipment) => (
                  <li key={shipment.id}>
                    <strong>{shipment.carrier_name}</strong>
                    <small dir="ltr">{shipment.tracking_number}</small>
                    {shipment.shipped_at && <small>ارسال: {formatDateFaFull(shipment.shipped_at)}</small>}
                    {shipment.delivered_at && <small>تحویل: {formatDateFaFull(shipment.delivered_at)}</small>}
                  </li>
                ))}
              </ul>
            )}
            {canShip && (
              <form className="admin-inline-form" onSubmit={submitShipment}>
                <div className="admin-form-grid">
                  <label>
                    شرکت حمل
                    <input value={carrier} onChange={(event) => setCarrier(event.target.value)} placeholder="مثلاً پست پیشتاز" />
                  </label>
                  <label>
                    شمارهٔ رهگیری
                    <input value={tracking} dir="ltr" onChange={(event) => setTracking(event.target.value)} />
                  </label>
                </div>
                <button className="admin-secondary-button" type="submit" disabled={isShipping}>
                  {isShipping
                    ? "در حال ثبت…"
                    : order.fulfillment_status === "shipped"
                      ? "به‌روزرسانی اطلاعات ارسال"
                      : "ثبت ارسال"}
                </button>
              </form>
            )}
            {order.tracking?.tracking_number && (
              <p className="admin-muted-note">
                کد رهگیری فعلی: <bdi dir="ltr">{order.tracking.tracking_number}</bdi>
                {order.tracking.carrier_name ? ` — ${order.tracking.carrier_name}` : ""}
              </p>
            )}
          </section>

          {isWooFlow && (
            <section className="admin-panel">
              <div className="admin-panel-heading">
                <div>
                  <span className="admin-eyebrow">تاریخچه</span>
                  <h3>تاریخچهٔ وضعیت</h3>
                </div>
              </div>
              {(order.history ?? []).length === 0 ? (
                <p className="admin-muted-note">تاریخچه‌ای ثبت نشده است.</p>
              ) : (
                <ul className="admin-timeline">
                  {order.history?.map((entry, index) => (
                    <li key={`${entry.at}-${index}`}>
                      <strong>{historyLabels[entry.kind] ?? entry.kind}</strong>
                      <span>
                        {entry.from ? `${stageLabels[entry.from as OrderStage] ?? entry.from} ← ` : ""}
                        {stageLabels[entry.to as OrderStage] ?? entry.to}
                      </span>
                      <small>{entry.actor}</small>
                      <small>{formatDateFaFull(entry.at)}</small>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}

          {(order.refunds ?? []).length > 0 && (
            <section className="admin-panel">
              <div className="admin-panel-heading">
                <div>
                  <span className="admin-eyebrow">بازپرداخت</span>
                  <h3>بازپرداخت‌ها</h3>
                </div>
              </div>
              <ul className="admin-timeline">
                {order.refunds?.map((refund) => (
                  <li key={refund.id}>
                    <span>{formatToman(refund.amount)}</span>
                    <small>{refund.reason}</small>
                    <StatusPill value={refund.status} label={refund.status} />
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="admin-panel">
            <div className="admin-panel-heading">
              <div>
                <span className="admin-eyebrow">گردش کار</span>
                <h3>تغییر وضعیت سفارش</h3>
              </div>
            </div>
            {allowed.length === 0 ? (
              <p className="admin-muted-note">این سفارش در وضعیت پایانی است و قابل تغییر نیست.</p>
            ) : (
              <div className="admin-row-actions">
                {allowed.map((status) => (
                  <ConfirmButton
                    key={status}
                    label={isWooFlow ? stageLabels[status as OrderStage] ?? status : orderTransitionLabels[status] ?? status}
                    confirmLabel="بله، ثبت شود"
                    message={`وضعیت سفارش به «${isWooFlow ? stageLabels[status as OrderStage] ?? status : orderStatusLabels[status] ?? status}» تغییر کند؟`}
                    onConfirm={() => void doTransition(status)}
                    disabled={isTransitioning}
                    danger={status === "cancelled"}
                  />
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </>
  );
}