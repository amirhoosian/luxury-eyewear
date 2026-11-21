"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useCart } from "@/context/CartContext";
import { useSession } from "@/context/SessionContext";
import { formatPrice, toPersianDigits } from "@/utils/format";
import { ArrowUpRight } from "@phosphor-icons/react";
import type { CommerceAddress, CommerceShippingMethod } from "@/lib/directus/types";

type AddressDraft = {
  recipient_name: string;
  phone: string;
  province: string;
  city: string;
  address_line1: string;
  postal_code: string;
};

const emptyDraft: AddressDraft = { recipient_name: "", phone: "", province: "", city: "", address_line1: "", postal_code: "" };

const emptyDraftErrors: Partial<Record<keyof AddressDraft, string>> = {};

const errorTranslations: Record<string, string> = {
  "Discount code is not valid for this order.": "کد تخفیف برای این سفارش معتبر نیست.",
  "Insufficient stock.": "موجودی کافی نیست؛ تعداد را کاهش دهید.",
  "A cart product is no longer published.": "یکی از محصولات سبد دیگر موجود نیست.",
  "Cart is empty.": "سبد خرید خالی است.",
  "Product is no longer available.": "این محصول دیگر موجود نیست.",
};

function translateCommerceError(message?: string): string | undefined {
  if (!message) return undefined;
  return errorTranslations[message] ?? message;
}

function validateDraft(draft: AddressDraft): Partial<Record<keyof AddressDraft, string>> {
  const errors: Partial<Record<keyof AddressDraft, string>> = {};
  if (!draft.recipient_name.trim()) errors.recipient_name = "نام گیرنده را وارد کنید.";
  if (!/^09\d{9}$/.test(draft.phone.replace(/\s/g, ""))) errors.phone = "شماره موبایل باید ۱۱ رقم و با ۰۹ شروع شود.";
  if (!draft.province.trim()) errors.province = "استان را وارد کنید.";
  if (!draft.city.trim()) errors.city = "شهر را وارد کنید.";
  if (draft.address_line1.trim().length < 10) errors.address_line1 = "آدرس دقیق‌تری وارد کنید.";
  if (!/^\d{10}$/.test(draft.postal_code.trim())) errors.postal_code = "کد پستی باید ۱۰ رقم باشد.";
  return errors;
}

export default function CheckoutContent() {
  const { status } = useSession();
  const { cart, serverCartActive, subtotal } = useCart();
  const [addresses, setAddresses] = useState<CommerceAddress[] | null>(null);
  const [selectedAddressId, setSelectedAddressId] = useState<number | null>(null);
  const [shippingMethods, setShippingMethods] = useState<CommerceShippingMethod[]>([]);
  const [shippingMethodId, setShippingMethodId] = useState<number | null>(null);
  const [discountCode, setDiscountCode] = useState("");
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [draft, setDraft] = useState<AddressDraft>(emptyDraft);
  const [draftErrors, setDraftErrors] = useState<Partial<Record<keyof AddressDraft, string>>>(emptyDraftErrors);
  const [message, setMessage] = useState<{ kind: "error" | "success"; text: string } | null>(null);
  const [placedOrder, setPlacedOrder] = useState<{ orderNumber: string; total: string; status: string } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (status !== "authenticated") return;
    const load = async () => {
      const [addressResponse, shippingResponse] = await Promise.all([
        fetch("/api/commerce/addresses", { cache: "no-store" }).catch(() => null),
        fetch("/api/commerce/shipping-methods", { cache: "no-store" }).catch(() => null),
      ]);
      if (addressResponse?.ok) {
        const payload = await addressResponse.json().catch(() => null);
        const list: CommerceAddress[] = Array.isArray(payload?.data) ? payload.data : [];
        setAddresses(list);
        setSelectedAddressId(list.find((address) => address.is_default)?.id ?? list[0]?.id ?? null);
        if (list.length === 0) setShowAddressForm(true);
      }
      if (shippingResponse?.ok) {
        const payload = await shippingResponse.json().catch(() => null);
        const list: CommerceShippingMethod[] = Array.isArray(payload?.data) ? payload.data : [];
        setShippingMethods(list);
        setShippingMethodId(list[0]?.id ?? null);
      }
    };
    void load();
  }, [status]);

  if (status === "loading") return <main className="checkout-page shell"><p className="form-message" role="status">در حال بررسی نشست…</p></main>;

  if (status === "guest") {
    return (
      <main className="checkout-page shell">
        <header className="page-heading">
          <span className="eyebrow">تسویه حساب</span>
          <h1>تکمیل سفارش</h1>
          <p>برای تکمیل خرید، وارد حساب کاربری شوید.</p>
        </header>
        <div className="empty-state">
          <strong>برای تکمیل خرید وارد حساب شوید.</strong>
          <p>سفارش‌ها به حساب کاربری متصل می‌شوند؛ سبد شما پس از ورود حفظ می‌شود.</p>
          <Link className="button button-light" href="/login">ورود به حساب</Link>
          <Link className="text-link" href="/register">ساخت حساب جدید</Link>
        </div>
      </main>
    );
  }

  if (placedOrder) {
    return (
      <main className="checkout-page shell">
        <div className="order-success">
          <span className="order-success-mark">O</span>
          <h1>سفارش شما ثبت شد.</h1>
          <p>شماره سفارش: <strong>{placedOrder.orderNumber}</strong></p>
          <p>مبلغ کل: {formatPrice(Number(placedOrder.total))} — وضعیت: در انتظار پرداخت</p>
          <p className="demo-note">پرداخت این سفارش از طریق انتقال بانکی و تأیید کارشناس فروشگاه انجام می‌شود؛ هیچ پرداخت آنلاینی در این مرحله انجام نشده است.</p>
          <div className="checkout-success-actions">
            <Link className="button button-light" href="/account/orders">سفارش‌های من</Link>
            <Link className="text-link" href="/products">ادامه خرید</Link>
          </div>
        </div>
      </main>
    );
  }

  if (cart.length === 0) {
    return (
      <main className="checkout-page shell">
        <header className="page-heading">
          <span className="eyebrow">تسویه حساب</span>
          <h1>تکمیل سفارش</h1>
          <p>آدرس و روش ارسال را انتخاب کنید.</p>
        </header>
        <div className="empty-state">
          <strong>سبد خرید شما خالی است.</strong>
          <p>برای تسویه حساب، ابتدا فریمی به سبد اضافه کنید.</p>
          <Link className="button button-light" href="/products">مشاهده فروشگاه</Link>
        </div>
      </main>
    );
  }

  const selectedShipping = shippingMethods.find((method) => method.id === shippingMethodId);
  const shippingCost = selectedShipping ? Number(selectedShipping.cost) : 0;

  const saveAddress = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const errors = validateDraft(draft);
    setDraftErrors(errors);
    if (Object.keys(errors).length > 0) return;
    const response = await fetch("/api/commerce/addresses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...draft, country: "ایران", is_default: (addresses?.length ?? 0) === 0 }),
    }).catch(() => null);
    if (response?.ok) {
      const payload = await response.json().catch(() => null);
      const created = payload?.data as CommerceAddress | undefined;
      if (created) {
        setAddresses((current) => [created, ...(current ?? [])]);
        setSelectedAddressId(created.id);
      }
      setShowAddressForm(false);
      setDraft(emptyDraft);
      setMessage(null);
      return;
    }
    const payload = await response?.json().catch(() => null);
    setMessage({ kind: "error", text: payload?.message ?? "ذخیره آدرس ممکن نشد." });
  };

  const placeOrder = async () => {
    if (!selectedAddressId) {
      setMessage({ kind: "error", text: "یک آدرس تحویل انتخاب کنید." });
      return;
    }
    if (!shippingMethodId) {
      setMessage({ kind: "error", text: "روش ارسال در دسترس نیست." });
      return;
    }
    setIsSubmitting(true);
    setMessage(null);
    const response = await fetch("/api/commerce/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Idempotency-Key": crypto.randomUUID() },
      body: JSON.stringify({
        address_id: selectedAddressId,
        shipping_method_id: shippingMethodId,
        discount_code: discountCode.trim() || undefined,
      }),
    }).catch(() => null);
    setIsSubmitting(false);
    const payload = await response?.json().catch(() => null);
    if (response?.ok && payload?.data) {
      setPlacedOrder({ orderNumber: payload.data.order_number, total: payload.data.total, status: payload.data.status });
      return;
    }
    setMessage({ kind: "error", text: translateCommerceError(payload?.message) ?? "ثبت سفارش ممکن نشد. دوباره تلاش کنید." });
  };

  const updateDraft = (key: keyof AddressDraft) => (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setDraft((current) => ({ ...current, [key]: event.target.value }));

  return (
    <main className="checkout-page shell">
      <header className="page-heading">
        <span className="eyebrow">تسویه حساب</span>
        <h1>تکمیل سفارش</h1>
        <p>آدرس و روش ارسال را انتخاب کنید. قیمت‌ها در سرور محاسبه و تأیید می‌شوند.</p>
      </header>

      <div className="checkout-layout">
        <div className="checkout-form">
          {!serverCartActive && (
            <p className="form-error" role="alert">سبد شما همگام‌سازی نشده است؛ صفحه را دوباره بارگذاری کنید.</p>
          )}

          <fieldset className="checkout-section">
            <legend>آدرس تحویل</legend>
            {addresses && addresses.length > 0 && (
              <div className="address-options">
                {addresses.map((address) => (
                  <label className={`shipping-option ${selectedAddressId === address.id ? "is-active" : ""}`} key={address.id}>
                    <input type="radio" name="address" checked={selectedAddressId === address.id} onChange={() => setSelectedAddressId(address.id)} />
                    <span className="shipping-option-label">
                      <strong>{address.recipient_name}</strong>
                      <small>{address.city}، {address.address_line1} — {toPersianDigits(address.postal_code)}</small>
                    </span>
                  </label>
                ))}
              </div>
            )}
            {!showAddressForm ? (
              <button className="text-link" type="button" onClick={() => setShowAddressForm(true)}>افزودن آدرس جدید</button>
            ) : (
              <form className="address-form" onSubmit={saveAddress} noValidate>
                <div className="field-grid">
                  <label className="field"><span>نام گیرنده</span><input value={draft.recipient_name} onChange={updateDraft("recipient_name")} aria-invalid={draftErrors.recipient_name ? true : undefined} /></label>
                  <label className="field"><span>شماره موبایل</span><input value={draft.phone} onChange={updateDraft("phone")} inputMode="tel" dir="ltr" aria-invalid={draftErrors.phone ? true : undefined} /></label>
                  <label className="field"><span>استان</span><input value={draft.province} onChange={updateDraft("province")} aria-invalid={draftErrors.province ? true : undefined} /></label>
                  <label className="field"><span>شهر</span><input value={draft.city} onChange={updateDraft("city")} aria-invalid={draftErrors.city ? true : undefined} /></label>
                </div>
                <label className="field"><span>آدرس کامل</span><textarea value={draft.address_line1} onChange={updateDraft("address_line1")} rows={2} aria-invalid={draftErrors.address_line1 ? true : undefined} /></label>
                <label className="field field-narrow"><span>کد پستی</span><input value={draft.postal_code} onChange={updateDraft("postal_code")} inputMode="numeric" dir="ltr" aria-invalid={draftErrors.postal_code ? true : undefined} /></label>
                {Object.values(draftErrors).filter(Boolean).length > 0 && <p className="form-error" role="alert">{Object.values(draftErrors).find(Boolean)}</p>}
                <button className="button button-outline" type="submit">ذخیره آدرس</button>
              </form>
            )}
          </fieldset>

          <fieldset className="checkout-section">
            <legend>روش ارسال</legend>
            {shippingMethods.length === 0 ? (
              <p className="muted-note">روش ارسالی در دسترس نیست.</p>
            ) : (
              <div className="shipping-options">
                {shippingMethods.map((method) => (
                  <label className={`shipping-option ${shippingMethodId === method.id ? "is-active" : ""}`} key={method.id}>
                    <input type="radio" name="shipping" checked={shippingMethodId === method.id} onChange={() => setShippingMethodId(method.id)} />
                    <span className="shipping-option-label"><strong>{method.name_fa}</strong><small>{method.estimated_days ? `حدود ${toPersianDigits(method.estimated_days)}` : ""}</small></span>
                    <span className="shipping-option-price">{formatPrice(Number(method.cost))}</span>
                  </label>
                ))}
              </div>
            )}
          </fieldset>

          <fieldset className="checkout-section">
            <legend>کد تخفیف</legend>
            <div className="checkout-discount">
              <input value={discountCode} onChange={(event) => setDiscountCode(event.target.value)} placeholder="کد تخفیف (اختیاری)" aria-label="کد تخفیف" dir="ltr" />
              <small>اعتبار کد در سرور هنگام ثبت سفارش بررسی می‌شود.</small>
            </div>
          </fieldset>

          <fieldset className="checkout-section">
            <legend>پرداخت</legend>
            <p className="payment-placeholder">پرداخت این سفارش به‌صورت انتقال بانکی (کارت به کارت) پس از ثبت سفارش انجام می‌شود و توسط کارشناس فروشگاه تأیید می‌گردد. درگاه پرداخت آنلاین در این نسخه فعال نیست.</p>
          </fieldset>

          {message && <p className={message.kind === "error" ? "form-error" : "form-message"} role={message.kind === "error" ? "alert" : "status"}>{message.text}</p>}
        </div>

        <aside className="order-summary" aria-label="خلاصه سفارش">
          <h2>خلاصه سفارش</h2>
          <ul className="checkout-items">
            {cart.map((item) => (
              <li key={`${item.product.id}-${item.variantId ?? "base"}`}>
                <span>{item.product.name}{item.selectedColor ? ` — ${item.selectedColor.name}` : ""} × {toPersianDigits(item.quantity)}</span>
                <strong>{formatPrice(item.product.price * item.quantity)}</strong>
              </li>
            ))}
          </ul>
          <div className="summary-row"><span>جمع اقلام</span><strong>{formatPrice(subtotal)}</strong></div>
          <div className="summary-row"><span>ارسال</span><strong>{selectedShipping ? formatPrice(shippingCost) : "—"}</strong></div>
          <div className="summary-row total-row"><span>مبلغ قابل پرداخت</span><strong>{formatPrice(subtotal + shippingCost)}</strong></div>
          <p className="demo-note">مبلغ نهایی پس از بررسی و تأیید سرور محاسبه می‌شود.</p>
          <button className="button button-light full-button" type="button" onClick={() => void placeOrder()} disabled={isSubmitting}>
            {isSubmitting ? "در حال ثبت…" : <>ثبت سفارش <ArrowUpRight size={17} weight="regular" aria-hidden="true" /></>}
          </button>
        </aside>
      </div>
    </main>
  );
}
