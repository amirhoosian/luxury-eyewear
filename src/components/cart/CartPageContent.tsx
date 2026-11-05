"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { useCart } from "@/context/CartContext";
import ProductImage from "@/components/ProductImage";
import { formatPrice, toPersianDigits } from "@/utils/format";
import { ArrowUpRight, Minus, Plus } from "@phosphor-icons/react";

export default function CartPageContent() {
  const { cart, totalItems, subtotal, discountAmount, totalPrice, appliedCoupon, applyCoupon, clearCoupon, updateQuantity, removeItem } = useCart();
  const [couponCode, setCouponCode] = useState("");
  const [couponMessage, setCouponMessage] = useState("");

  const submitCoupon = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const result = applyCoupon(couponCode);
    setCouponMessage(result.message);
    if (result.success) setCouponCode("");
  };

  if (cart.length === 0) {
    return (
      <main className="cart-page shell">
        <header className="page-heading">
          <span className="eyebrow">سبد خرید</span>
          <h1>سبد شما</h1>
        </header>
        <div className="empty-state">
          <strong>سبد خرید شما خالی است.</strong>
          <p>از فروشگاه ناوا فریم مورد علاقه‌تان را انتخاب کنید.</p>
          <Link className="button button-light" href="/products">مشاهده فروشگاه</Link>
        </div>
      </main>
    );
  }

  return (
    <main className="cart-page shell">
      <header className="page-heading">
        <span className="eyebrow">سبد خرید</span>
        <h1>سبد شما</h1>
        <p>{toPersianDigits(totalItems)} کالا در سبد شما قرار دارد.</p>
      </header>

      <div className="cart-page-layout">
        <section className="cart-lines" aria-label="اقلام سبد خرید">
          {cart.map((item) => (
            <article className="cart-line" key={`${item.product.id}-${item.selectedColor.name}`}>
              <div className="cart-line-image">
                <ProductImage src={item.product.images[0]} alt={item.product.name} productName={item.product.name} fill sizes="120px" />
              </div>
              <div className="cart-line-details">
                <div className="cart-line-topline">
                  <Link href={`/product/${item.product.slug}`}><h3>{item.product.name}</h3></Link>
                  <span>{formatPrice(item.product.price)}</span>
                </div>
                <div className="cart-color"><i style={{ backgroundColor: item.selectedColor.value }} />{item.selectedColor.name}</div>
                <div className="cart-line-bottomline">
                  <div className="quantity-control" aria-label={`تعداد ${item.product.name}`}>
                    <button type="button" onClick={() => updateQuantity(item.product.id, item.selectedColor, item.quantity - 1)} aria-label="کم کردن"><Minus size={14} weight="regular" aria-hidden="true" /></button>
                    <span>{toPersianDigits(item.quantity)}</span>
                    <button type="button" onClick={() => updateQuantity(item.product.id, item.selectedColor, item.quantity + 1)} aria-label="زیاد کردن"><Plus size={14} weight="regular" aria-hidden="true" /></button>
                  </div>
                  <button className="remove-button" type="button" onClick={() => removeItem(item.product.id, item.selectedColor)}>حذف</button>
                </div>
              </div>
            </article>
          ))}
        </section>

        <aside className="order-summary" aria-label="خلاصه سفارش">
          <h2>خلاصه سفارش</h2>
          <div className="summary-row"><span>جمع اقلام</span><strong>{formatPrice(subtotal)}</strong></div>
          {appliedCoupon && (
            <div className="summary-row discount-row"><span>تخفیف ({appliedCoupon.code})</span><strong>-{formatPrice(discountAmount)}</strong></div>
          )}
          <div className="summary-row"><span>هزینه ارسال</span><strong>در مرحله پرداخت</strong></div>
          <div className="summary-row total-row"><span>مبلغ نهایی</span><strong>{formatPrice(totalPrice)}</strong></div>

          <form className="coupon-form" onSubmit={submitCoupon} noValidate>
            <input value={couponCode} onChange={(event) => setCouponCode(event.target.value)} placeholder="کد تخفیف" aria-label="کد تخفیف" />
            <button type="submit">اعمال</button>
          </form>
          {couponMessage && <p className="coupon-message" role="status">{couponMessage}</p>}
          {appliedCoupon && <button className="remove-button" type="button" onClick={clearCoupon}>حذف کد تخفیف</button>}

          <Link className="button button-light full-button" href="/checkout">ادامه و پرداخت <ArrowUpRight size={17} weight="regular" aria-hidden="true" /></Link>
          <p className="demo-note">این فروشگاه در نسخه نمایشی است؛ ثبت سفارش واقعی در فاز بعد فعال می‌شود.</p>
        </aside>
      </div>
    </main>
  );
}
