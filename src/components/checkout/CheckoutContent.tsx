"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { useCart } from "@/context/CartContext";
import { useDemoAuth } from "@/context/DemoAuthContext";
import { formatPrice, toPersianDigits } from "@/utils/format";
import { ArrowUpRight } from "@phosphor-icons/react";

type ShippingMethod = "express" | "post";

type FieldErrors = Partial<Record<"fullName" | "phone" | "province" | "city" | "address" | "postalCode", string>>;

const shippingOptions: { key: ShippingMethod; label: string; detail: string; cost: number }[] = [
  { key: "express", label: "پیک اختصاصی", detail: "تحویل همان روز در شهر مشهد", cost: 120000 },
  { key: "post", label: "پست پیشتاز", detail: "۲ تا ۴ روز کاری، سراسر ایران", cost: 65000 },
];

function validate(fields: { fullName: string; phone: string; province: string; city: string; address: string; postalCode: string }): FieldErrors {
  const errors: FieldErrors = {};
  if (!fields.fullName.trim()) errors.fullName = "نام و نام خانوادگی را وارد کنید.";
  if (!/^09\d{9}$/.test(fields.phone.replace(/\s/g, ""))) errors.phone = "شماره موبایل باید ۱۱ رقم و با ۰۹ شروع شود.";
  if (!fields.province.trim()) errors.province = "استان را وارد کنید.";
  if (!fields.city.trim()) errors.city = "شهر را وارد کنید.";
  if (fields.address.trim().length < 10) errors.address = "آدرس دقیق‌تری وارد کنید.";
  if (!/^\d{10}$/.test(fields.postalCode.trim())) errors.postalCode = "کد پستی باید ۱۰ رقم باشد.";
  return errors;
}

export default function CheckoutContent() {
  const { cart, subtotal, discountAmount, totalPrice, clearCart, appliedCoupon } = useCart();
  const { user } = useDemoAuth();
  const [fields, setFields] = useState({ fullName: user?.name ?? "", phone: user?.phone ?? "", province: "", city: "", address: "", postalCode: "" });
  const [shipping, setShipping] = useState<ShippingMethod>("post");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [orderId, setOrderId] = useState<string | null>(null);

  const selectedShipping = shippingOptions.find((option) => option.key === shipping) ?? shippingOptions[1];
  const finalTotal = totalPrice + selectedShipping.cost;

  const update = (key: keyof typeof fields) => (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFields((current) => ({ ...current, [key]: event.target.value }));
  };

  const placeOrder = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors = validate(fields);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;
    setOrderId(`NVA-${Math.floor(1000 + Math.random() * 9000)}`);
    clearCart();
  };

  if (orderId) {
    return (
      <main className="checkout-page shell">
        <div className="order-success">
          <span className="order-success-mark">N</span>
          <h1>سفارش شما ثبت شد.</h1>
          <p>شماره سفارش: <strong>{orderId}</strong></p>
          <p className="demo-note">نسخه نمایشی: هیچ سفارش واقعی ثبت نشده و پرداختی انجام نشده است.</p>
          <Link className="button button-light" href="/products">ادامه خرید</Link>
        </div>
      </main>
    );
  }

  if (cart.length === 0) {
    return (
      <main className="checkout-page shell">
        <div className="empty-state">
          <strong>سبد خرید شما خالی است.</strong>
          <p>برای تسویه حساب، ابتدا فریمی به سبد اضافه کنید.</p>
          <Link className="button button-light" href="/products">مشاهده فروشگاه</Link>
        </div>
      </main>
    );
  }

  const field = (key: keyof typeof fields) => (
    { value: fields[key], onChange: update(key), "aria-invalid": errors[key] ? true : undefined } as const
  );

  return (
    <main className="checkout-page shell">
      <header className="page-heading">
        <span className="eyebrow">تسویه حساب</span>
        <h1>تکمیل سفارش</h1>
        <p>اطلاعات ارسال را تکمیل کنید. پرداخت واقعی در فاز بعدی فعال می‌شود.</p>
      </header>

      <form className="checkout-layout" onSubmit={placeOrder} noValidate>
        <div className="checkout-form">
          <fieldset className="checkout-section">
            <legend>اطلاعات تماس</legend>
            <div className="field-grid">
              <label className="field"><span>نام و نام خانوادگی</span><input {...field("fullName")} autoComplete="name" /></label>
              <label className="field"><span>شماره موبایل</span><input {...field("phone")} inputMode="tel" autoComplete="tel" placeholder="۰۹۱۲۳۴۵۶۷۸۹" dir="ltr" /></label>
            </div>
          </fieldset>

          <fieldset className="checkout-section">
            <legend>آدرس تحویل</legend>
            <div className="field-grid">
              <label className="field"><span>استان</span><input {...field("province")} autoComplete="address-level1" /></label>
              <label className="field"><span>شهر</span><input {...field("city")} autoComplete="address-level2" /></label>
            </div>
            <label className="field"><span>آدرس کامل</span><textarea {...field("address")} rows={2} autoComplete="street-address" /></label>
            <label className="field field-narrow"><span>کد پستی</span><input {...field("postalCode")} inputMode="numeric" dir="ltr" /></label>
          </fieldset>

          <fieldset className="checkout-section">
            <legend>روش ارسال</legend>
            <div className="shipping-options">
              {shippingOptions.map((option) => (
                <label className={`shipping-option ${shipping === option.key ? "is-active" : ""}`} key={option.key}>
                  <input type="radio" name="shipping" value={option.key} checked={shipping === option.key} onChange={() => setShipping(option.key)} />
                  <span className="shipping-option-label"><strong>{option.label}</strong><small>{option.detail}</small></span>
                  <span className="shipping-option-price">{option.cost === 0 ? "رایگان" : formatPrice(option.cost)}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset className="checkout-section">
            <legend>پرداخت</legend>
            <p className="payment-placeholder">اتصال به درگاه پرداخت در مرحله بعد (یکپارچه‌سازی Directus) فعال می‌شود. اکنون هیچ مبلغی دریافت نمی‌شود.</p>
          </fieldset>

          {Object.keys(errors).length > 0 && <p className="form-error" role="alert">لطفاً خطاهای مشخص‌شده را برطرف کنید.</p>}
        </div>

        <aside className="order-summary" aria-label="خلاصه سفارش">
          <h2>خلاصه سفارش</h2>
          <ul className="checkout-items">
            {cart.map((item) => (
              <li key={`${item.product.id}-${item.selectedColor.name}`}>
                <span>{item.product.name} × {toPersianDigits(item.quantity)}</span>
                <strong>{formatPrice(item.product.price * item.quantity)}</strong>
              </li>
            ))}
          </ul>
          <div className="summary-row"><span>جمع اقلام</span><strong>{formatPrice(subtotal)}</strong></div>
          {appliedCoupon && <div className="summary-row discount-row"><span>تخفیف ({appliedCoupon.code})</span><strong>-{formatPrice(discountAmount)}</strong></div>}
          <div className="summary-row"><span>ارسال ({selectedShipping.label})</span><strong>{formatPrice(selectedShipping.cost)}</strong></div>
          <div className="summary-row total-row"><span>مبلغ نهایی</span><strong>{formatPrice(finalTotal)}</strong></div>
          <button className="button button-light full-button" type="submit">ثبت سفارش <ArrowUpRight size={17} weight="regular" aria-hidden="true" /></button>
          <p className="demo-note">نسخه نمایشی: سفارش واقعی ثبت نمی‌شود.</p>
        </aside>
      </form>
    </main>
  );
}
