"use client";

import { useState, type FormEvent } from "react";
import { useCart } from "@/context/CartContext";

function formatPrice(price: number): string {
  return `${new Intl.NumberFormat("fa-IR").format(price)} تومان`;
}

export default function CouponSection() {
  const { appliedCoupon, discountAmount, applyCoupon, clearCoupon } = useCart();
  const [code, setCode] = useState("");
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const result = applyCoupon(code);
    setMessage(result.message);
    setIsError(!result.success);
    if (result.success) setCode("");
  };

  const remove = () => {
    clearCoupon();
    setMessage("کد تخفیف حذف شد.");
    setIsError(false);
  };

  return (
    <section className="coupon-section" aria-labelledby="coupon-title">
      <div className="coupon-heading">
        <span className="eyebrow">پیشنهاد شما</span>
        <h3 id="coupon-title">کد تخفیف</h3>
      </div>
      {appliedCoupon ? (
        <div className="coupon-applied">
          <div><strong>{appliedCoupon.code}</strong><span>{appliedCoupon.label}</span></div>
          <strong className="coupon-discount">{formatPrice(discountAmount)} تخفیف</strong>
          <button type="button" onClick={remove}>حذف کد</button>
        </div>
      ) : (
        <form className="coupon-form" onSubmit={submit} noValidate>
          <label className="sr-only" htmlFor="coupon-code">کد تخفیف</label>
          <input id="coupon-code" dir="ltr" value={code} onChange={(event) => setCode(event.target.value)} placeholder="کد تخفیف را وارد کنید" autoComplete="off" />
          <button type="submit">اعمال</button>
        </form>
      )}
      {message && <p className={isError ? "coupon-message coupon-error" : "coupon-message"} role={isError ? "alert" : "status"}>{message}</p>}
    </section>
  );
}
