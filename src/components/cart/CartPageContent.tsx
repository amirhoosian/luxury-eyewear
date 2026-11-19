"use client";

import Link from "next/link";
import { useCart } from "@/context/CartContext";
import ProductImage from "@/components/ProductImage";
import { formatPrice, toPersianDigits } from "@/utils/format";
import { ArrowUpRight, Minus, Plus } from "@phosphor-icons/react";

export default function CartPageContent() {
  const { cart, totalItems, subtotal, updateQuantity, removeItem, clearCart, serverCartActive } = useCart();

  if (cart.length === 0) {
    return (
      <main className="cart-page shell">
        <header className="page-heading">
          <span className="eyebrow">سبد خرید</span>
          <h1>سبد شما</h1>
        </header>
        <div className="empty-state">
          <strong>سبد خرید شما خالی است.</strong>
          <p>از فروشگاه ONYX SHOP فریم مورد علاقه‌تان را انتخاب کنید.</p>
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
            <article className="cart-line" key={`${item.product.id}-${item.variantId ?? "base"}`}>
              <div className="cart-line-image">
                {item.product.images[0]
                  ? <ProductImage src={item.product.images[0]} alt={item.product.name} productName={item.product.name} fill sizes="120px" />
                  : <span className="cart-line-empty" aria-hidden="true">O</span>}
              </div>
              <div className="cart-line-details">
                <div className="cart-line-topline">
                  <Link href={`/product/${item.product.slug}`}><h3>{item.product.name}</h3></Link>
                  <span>{formatPrice(item.product.price)}</span>
                </div>
                {item.selectedColor && <div className="cart-color"><i style={{ backgroundColor: item.selectedColor.value }} />{item.selectedColor.name}</div>}
                <div className="cart-line-bottomline">
                  <div className="quantity-control" aria-label={`تعداد ${item.product.name}`}>
                    <button type="button" onClick={() => void updateQuantity(item.product.id, item.variantId, item.quantity - 1)} aria-label="کم کردن"><Minus size={14} weight="regular" aria-hidden="true" /></button>
                    <span>{toPersianDigits(item.quantity)}</span>
                    <button type="button" onClick={() => void updateQuantity(item.product.id, item.variantId, item.quantity + 1)} aria-label="زیاد کردن"><Plus size={14} weight="regular" aria-hidden="true" /></button>
                  </div>
                  <button className="remove-button" type="button" onClick={() => void removeItem(item.product.id, item.variantId)}>حذف</button>
                </div>
              </div>
            </article>
          ))}
          <button className="remove-button" type="button" onClick={clearCart}>پاک کردن سبد</button>
        </section>

        <aside className="order-summary" aria-label="خلاصه سفارش">
          <h2>خلاصه سفارش</h2>
          <div className="summary-row"><span>جمع اقلام</span><strong>{formatPrice(subtotal)}</strong></div>
          <div className="summary-row"><span>هزینه ارسال</span><strong>در مرحله پرداخت</strong></div>
          <div className="summary-row total-row"><span>مبلغ نهایی</span><strong>{formatPrice(subtotal)}</strong></div>
          <Link className="button button-light full-button" href="/checkout">ادامه و پرداخت <ArrowUpRight size={17} weight="regular" aria-hidden="true" /></Link>
          {serverCartActive
            ? <p className="demo-note">کدهای تخفیف و هزینه ارسال در مرحله تسویه حساب با محاسبه سرور اعمال می‌شود.</p>
            : <p className="demo-note">برای تکمیل خرید، در مرحله پرداخت وارد حساب شوید؛ سبد شما حفظ می‌شود.</p>}
        </aside>
      </div>
    </main>
  );
}
