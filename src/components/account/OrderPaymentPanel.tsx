"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useSession } from "@/context/SessionContext";
import { formatPrice } from "@/utils/format";
import { toUserMessage } from "@/lib/errors/messages";
import {
  fulfillmentStatusLabels,
  paymentStatusLabels,
  stageLabels,
  stageMessage,
  type OrderFulfillmentStatus,
  type OrderPaymentStatus,
  type OrderStage,
} from "@/lib/orders/lifecycle";

type PaymentRow = {
  id: number;
  status: string;
  amount: string;
  reference_number: string | null;
  submitted_at: string | null;
  reviewed_at: string | null;
  rejection_reason: string | null;
  receipt_url: string | null;
};

type OrderRow = {
  id: number;
  order_number: string;
  total: string;
  stage: OrderStage;
  payment_status: OrderPaymentStatus;
  fulfillment_status: OrderFulfillmentStatus;
  status_message: string;
  can_submit_receipt: boolean;
  payments: PaymentRow[];
  tracking: { carrier_name: string; tracking_number: string; shipped_at: string | null } | null;
};

type PaymentAccount = {
  account_name: string | null;
  bank_name: string | null;
  account_number: string | null;
  sort_code: string | null;
  iban: string | null;
  bic: string | null;
};

type PaymentInfo = {
  enabled: boolean;
  title: string;
  description: string;
  instructions: string;
  accounts: PaymentAccount[];
  configured: boolean;
  missing_configuration: boolean;
  message: string | null;
};

const MAX_RECEIPT_BYTES = 5 * 1024 * 1024;
const ALLOWED_EXTENSIONS = ["pdf", "jpg", "jpeg", "png", "webp"];

const accountLabels: { key: keyof PaymentAccount; label: string }[] = [
  { key: "account_name", label: "نام صاحب حساب" },
  { key: "bank_name", label: "بانک" },
  { key: "account_number", label: "شماره کارت / حساب" },
  { key: "sort_code", label: "کد شعبه" },
  { key: "iban", label: "شبا" },
  { key: "bic", label: "شناسه بانکی" },
];

const formatDate = (value: string | null) => {
  if (!value) return null;
  try {
    return new Intl.DateTimeFormat("fa-IR", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
  } catch {
    return value;
  }
};

export default function OrderPaymentPanel({ orderId }: { orderId: string }) {
  const { status } = useSession();
  const [order, setOrder] = useState<OrderRow | null>(null);
  const [paymentInfo, setPaymentInfo] = useState<PaymentInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reference, setReference] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [orderResponse, paymentResponse] = await Promise.all([
        fetch(`/api/commerce/orders/${orderId}`, { cache: "no-store" }),
        fetch(`/api/commerce/payment-info?order_id=${encodeURIComponent(orderId)}`, { cache: "no-store" }),
      ]);
      const orderPayload = await orderResponse.json().catch(() => null);
      if (!orderResponse.ok) {
        setError(toUserMessage(orderPayload, "خواندن سفارش ممکن نشد."));
        return;
      }
      setOrder(orderPayload?.data ?? null);
      if (paymentResponse.ok) {
        const paymentPayload = await paymentResponse.json().catch(() => null);
        setPaymentInfo(paymentPayload?.data ?? null);
      } else {
        const paymentPayload = await paymentResponse.json().catch(() => null);
        setPaymentInfo({
          enabled: false,
          title: "انتقال بانکی (کارت به کارت)",
          description: "",
          instructions: "",
          accounts: [],
          configured: false,
          missing_configuration: true,
          message: toUserMessage(paymentPayload, "اطلاعات پرداخت در دسترس نیست."),
        });
      }
    } catch {
      setError("خواندن اطلاعات سفارش ممکن نشد؛ اتصال اینترنت را بررسی کنید.");
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  useEffect(() => {
    if (status !== "authenticated") return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- بارگذاری اولیه پس از نصب
    void load();
  }, [load, status]);

  const copy = async (key: string, value: string | null) => {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopied(key);
      window.setTimeout(() => setCopied(null), 1800);
    } catch {
      setCopied(null);
    }
  };

  const submitReceipt = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!order || uploading) return;
    setUploadError(null);
    setSuccess(null);

    if (!file) {
      setUploadError("فایل رسید پرداخت را انتخاب کنید.");
      return;
    }
    if (file.size === 0) {
      setUploadError("فایل رسید خالی است.");
      return;
    }
    if (file.size > MAX_RECEIPT_BYTES) {
      setUploadError("حجم فایل رسید نباید بیشتر از ۵ مگابایت باشد.");
      return;
    }
    const extension = (file.name.split(".").pop() ?? "").toLowerCase();
    if (!ALLOWED_EXTENSIONS.includes(extension)) {
      setUploadError("فرمت فایل رسید باید PDF، JPG، PNG یا WEBP باشد.");
      return;
    }

    setUploading(true);
    const form = new FormData();
    form.append("receipt", file, file.name);
    if (reference.trim()) form.append("reference_number", reference.trim());

    try {
      const response = await fetch(`/api/commerce/orders/${order.id}/receipt`, {
        method: "POST",
        body: form,
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        setUploadError(toUserMessage(payload, "ثبت رسید پرداخت ممکن نشد."));
        return;
      }
      setSuccess("رسید پرداخت شما دریافت شد و سفارش در انتظار تأیید مدیریت است.");
      setFile(null);
      setReference("");
      if (fileInput.current) fileInput.current.value = "";
      await load();
    } catch {
      setUploadError("ثبت رسید پرداخت ممکن نشد؛ اتصال اینترنت را بررسی کنید.");
    } finally {
      setUploading(false);
    }
  };

  if (status === "loading" || loading) {
    return <p className="form-message" role="status">در حال خواندن اطلاعات سفارش…</p>;
  }

  if (status === "guest") {
    return (
      <div className="empty-state">
        <strong>برای مشاهده و پرداخت سفارش وارد حساب شوید.</strong>
        <p>سفارش شما پس از ورود نمایش داده می‌شود.</p>
        <Link className="button button-light" href="/login">ورود به حساب</Link>
      </div>
    );
  }

  if (error && !order) {
    return (
      <div className="empty-state">
        <p className="form-error" role="alert">{error}</p>
        <button className="button button-outline" type="button" onClick={() => void load()}>تلاش دوباره</button>
      </div>
    );
  }

  if (!order) {
    return <p className="form-error" role="alert">سفارش پیدا نشد.</p>;
  }

  const latestPayment = order.payments[order.payments.length - 1] ?? null;
  const canUpload = order.can_submit_receipt && Boolean(paymentInfo?.enabled && paymentInfo.configured) && !uploading;

  return (
    <section className="account-panel order-payment" aria-label={`پرداخت سفارش ${order.order_number}`}>
      <div className="order-payment-head">
        <div>
          <span className="eyebrow">پرداخت سفارش</span>
          <h2>{order.order_number}</h2>
        </div>
        <span className="order-status">{stageLabels[order.stage] ?? order.stage}</span>
      </div>

      <p className="order-payment-status" role="status">{order.status_message || stageMessage(order.stage, order.tracking)}</p>

      <div className="order-payment-amount">
        <span>مبلغ قابل پرداخت</span>
        <strong>{formatPrice(Number(order.total))}</strong>
        <small>پرداخت به‌صورت کارت‌به‌کارت انجام می‌شود؛ هیچ پرداخت آنلاینی در این صفحه انجام نمی‌شود.</small>
      </div>

      <div className="order-payment-grid">
        <section className="payment-card-panel">
          <h3>اطلاعات پرداخت</h3>
          {!paymentInfo || !paymentInfo.enabled ? (
            <p className="form-error" role="alert">
              {paymentInfo?.message ?? "اطلاعات پرداخت فروشگاه در دسترس نیست. لطفاً با پشتیبانی تماس بگیرید."}
            </p>
          ) : paymentInfo.missing_configuration ? (
            <p className="form-error" role="alert">
              {paymentInfo.message ?? "اطلاعات کارت فروشگاه هنوز تکمیل نشده است. لطفاً مبلغی واریز نکنید و با پشتیبانی تماس بگیرید."}
            </p>
          ) : (
            <>
              <p className="payment-card-title">{paymentInfo.title}</p>
              {paymentInfo.description && <p className="muted-note">{paymentInfo.description}</p>}
              {paymentInfo.accounts.map((account, index) => (
                <div className="payment-account" key={`${account.account_number ?? "account"}-${index}`}>
                  {accountLabels.map(({ key, label }) => {
                    const value = account[key];
                    if (!value) return null;
                    const copyable = key === "account_number" || key === "iban" || key === "sort_code" || key === "bic";
                    return (
                      <div className="payment-account-row" key={key}>
                        <span>{label}</span>
                        <span className="payment-account-value">
                          <bdi dir="ltr">{value}</bdi>
                          {copyable && (
                            <button
                              className="text-link"
                              type="button"
                              onClick={() => void copy(`${key}-${index}`, value)}
                            >
                              {copied === `${key}-${index}` ? "کپی شد" : "کپی"}
                            </button>
                          )}
                        </span>
                      </div>
                    );
                  })}
                </div>
              ))}
              {paymentInfo.instructions && (
                <p className="payment-instructions" dir="rtl">{paymentInfo.instructions}</p>
              )}
            </>
          )}
        </section>

        <section className="payment-upload-panel">
          <h3>ارسال رسید پرداخت</h3>
          {order.can_submit_receipt ? (
            <form className="payment-upload-form" onSubmit={submitReceipt}>
              <label className="field">
                <span>فایل رسید (PDF، JPG، PNG یا WEBP — حداکثر ۵ مگابایت)</span>
                <input
                  ref={fileInput}
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png,.webp"
                  onChange={(event) => {
                    setFile(event.target.files?.[0] ?? null);
                    setUploadError(null);
                  }}
                />
              </label>
              <label className="field">
                <span>شماره پیگیری تراکنش (اختیاری)</span>
                <input
                  value={reference}
                  onChange={(event) => setReference(event.target.value)}
                  placeholder="مثلاً شماره ارجاع یا ۴ رقم آخر کارت"
                  dir="ltr"
                />
              </label>
              {uploadError && <p className="form-error" role="alert">{uploadError}</p>}
              <button className="button button-outline" type="submit" disabled={!canUpload}>
                {uploading ? "در حال ارسال…" : "ارسال رسید پرداخت"}
              </button>
              <p className="demo-note">پس از ارسال، سفارش به «در انتظار تأیید پرداخت» می‌رود. ارسال رسید به معنای تأیید پرداخت نیست.</p>
            </form>
          ) : (
            <p className="muted-note">
              {order.payment_status === "receipt_submitted"
                ? "رسید پرداخت شما دریافت شده و در انتظار بررسی مدیریت است."
                : order.payment_status === "approved"
                  ? "پرداخت شما تأیید شده است."
                  : "در وضعیت فعلی سفارش امکان ارسال رسید وجود ندارد."}
            </p>
          )}

          {success && <p className="form-message" role="status">{success}</p>}

          {latestPayment?.rejection_reason && (
            <p className="form-error" role="alert">دلیل رد پرداخت: {latestPayment.rejection_reason}</p>
          )}
        </section>
      </div>

      <section className="payment-status-panel">
        <h3>وضعیت سفارش</h3>
        <div className="detail-line">
          <span>وضعیت پرداخت</span>
          <strong>{paymentStatusLabels[order.payment_status] ?? order.payment_status}</strong>
        </div>
        <div className="detail-line">
          <span>وضعیت ارسال</span>
          <strong>{fulfillmentStatusLabels[order.fulfillment_status] ?? order.fulfillment_status}</strong>
        </div>
        {order.tracking?.tracking_number && (
          <div className="detail-line">
            <span>کد رهگیری</span>
            <strong>
              {order.tracking.carrier_name ? `${order.tracking.carrier_name} — ` : ""}
              <bdi dir="ltr">{order.tracking.tracking_number}</bdi>
            </strong>
          </div>
        )}
        {(order.payments ?? []).length > 0 && (
          <div className="payment-history">
            {order.payments.map((payment) => (
              <div className="detail-line" key={payment.id}>
                <span>
                  {formatDate(payment.submitted_at) ?? "—"}
                  {payment.reference_number ? ` — پیگیری: ${payment.reference_number}` : ""}
                  {payment.rejection_reason ? ` — ${payment.rejection_reason}` : ""}
                </span>
                <span>
                  {paymentStatusLabels[payment.status as OrderPaymentStatus] ?? payment.status}
                  {payment.receipt_url && (
                    <>
                      {" · "}
                      <a className="text-link" href={payment.receipt_url} target="_blank" rel="noreferrer">مشاهده رسید</a>
                    </>
                  )}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      <div className="checkout-success-actions">
        <Link className="button button-light" href="/account/orders">سفارش‌های من</Link>
        <Link className="text-link" href="/products">ادامه خرید</Link>
      </div>
    </section>
  );
}