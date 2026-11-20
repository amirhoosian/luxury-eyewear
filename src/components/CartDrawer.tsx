"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useCart } from "@/context/CartContext";
import ProductImage from "@/components/ProductImage";
import { calculateLineTotal } from "@/context/cartUtils";
import { formatPrice, toPersianDigits } from "@/utils/format";
import { Minus, Plus, ShoppingBagOpen, X } from "@phosphor-icons/react";

export default function CartDrawer() {
  const { cart, totalItems, subtotal, isCartOpen, closeCart, clearCart, updateQuantity, removeItem, serverCartActive } = useCart();
  const [isRendered, setIsRendered] = useState(isCartOpen);
  const [isClosing, setIsClosing] = useState(false);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (isCartOpen) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setIsRendered(true);
      setIsClosing(false);
      closeButtonRef.current?.focus();
      return;
    }
    if (!isRendered) return;
    setIsClosing(true);
    const timer = window.setTimeout(() => setIsRendered(false), 240);
    return () => window.clearTimeout(timer);
  }, [isCartOpen, isRendered]);

  useEffect(() => {
    if (!isRendered) return;
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === "Escape") closeCart(); };
    document.addEventListener("keydown", onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [closeCart, isRendered]);

  if (!isRendered) return null;

  return (
    <div className={`drawer-layer ${isClosing ? "is-closing" : ""}`} role="presentation">
      <button className="drawer-backdrop" type="button" aria-label="بستن سبد خرید" onClick={closeCart} />
      <aside className="cart-drawer" role="dialog" aria-modal="true" aria-labelledby="cart-title">
        <div className="drawer-header">
          <div><span className="eyebrow">انتخاب‌های شما</span><h2 id="cart-title">سبد خرید</h2></div>
          <button ref={closeButtonRef} className="close-button" type="button" onClick={closeCart} aria-label="بستن"><X size={24} weight="regular" aria-hidden="true" /></button>
        </div>
        {cart.length === 0 ? <div className="empty-cart"><ShoppingBagOpen className="empty-cart-icon" size={64} weight="thin" aria-hidden="true" /><h3>سبد شما خالی است</h3><p>فریم مورد علاقه‌تان را از کلکسیون انتخاب کنید.</p><Link className="button button-light" href="/products" onClick={closeCart}>مشاهده کلکسیون</Link></div> : (
          <>
            <div className="cart-lines">
              {cart.map((item) => (
                <div className="cart-line" key={`${item.product.id}-${item.variantId ?? "base"}`}>
                  <div className="cart-line-image">
                    {item.product.images[0]
                      ? <ProductImage src={item.product.images[0]} alt={item.product.name} productName={item.product.name} fill sizes="88px" />
                      : <span className="cart-line-empty" aria-hidden="true">O</span>}
                  </div>
                  <div className="cart-line-details">
                    <div className="cart-line-topline">
                      <div className="cart-line-copy">
                        <h3><Link href={`/product/${item.product.slug}`}>{item.product.name}</Link></h3>
                        {item.selectedColor && <span className="cart-color"><i style={{ backgroundColor: item.selectedColor.value }} />{item.selectedColor.name}</span>}
                        {!item.product.inStock && <span className="cart-stock-note">این فریم در حال حاضر موجود نیست.</span>}
                      </div>
                      <button className="remove-button" type="button" onClick={() => void removeItem(item.product.id, item.variantId)}>حذف</button>
                    </div>
                    <div className="cart-line-bottomline">
                      <div className="quantity-control" aria-label={`تعداد ${item.product.name}`}>
                        <button type="button" onClick={() => void updateQuantity(item.product.id, item.variantId, item.quantity - 1)} aria-label="کم کردن"><Minus size={15} weight="regular" aria-hidden="true" /></button>
                        <span>{toPersianDigits(item.quantity)}</span>
                        <button type="button" onClick={() => void updateQuantity(item.product.id, item.variantId, item.quantity + 1)} aria-label="زیاد کردن"><Plus size={15} weight="regular" aria-hidden="true" /></button>
                      </div>
                      <strong>{formatPrice(calculateLineTotal(item.product.price, item.quantity))}</strong>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <div className="drawer-summary">
              <div className="summary-row"><span>تعداد کالا</span><strong>{toPersianDigits(totalItems)}</strong></div>
              <div className="summary-row"><span>جمع جزء</span><strong>{formatPrice(subtotal)}</strong></div>
              <div className="summary-row total-row"><span>مبلغ نهایی</span><strong>{formatPrice(subtotal)}</strong></div>
              <Link className="button button-light full-button" href="/checkout" onClick={closeCart}>ادامه به پرداخت</Link>
              <Link className="text-link cart-continue" href="/products" onClick={closeCart}>ادامه خرید</Link>
              {serverCartActive && <p className="drawer-message" role="status">کدهای تخفیف و هزینه ارسال در مرحله تسویه حساب اعمال می‌شود.</p>}
              <button className="clear-button" type="button" onClick={clearCart}>پاک کردن سبد</button>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
