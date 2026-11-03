"use client";

import { useEffect, useRef, useState } from "react";
import { useCart } from "@/context/CartContext";
import ProductImage from "@/components/ProductImage";

function formatPrice(price: number): string {
  return `${new Intl.NumberFormat("fa-IR").format(price)} تومان`;
}

export default function CartDrawer() {
  const { cart, totalItems, totalPrice, isCartOpen, closeCart, clearCart, updateQuantity, removeItem } = useCart();
  const [checkoutMessage, setCheckoutMessage] = useState("");
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isCartOpen) return;

    closeButtonRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeCart();
    };
    document.addEventListener("keydown", onKeyDown);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = "";
    };
  }, [closeCart, isCartOpen]);

  if (!isCartOpen) return null;

  return (
    <div className="drawer-layer" role="presentation">
      <button className="drawer-backdrop" type="button" aria-label="بستن سبد خرید" onClick={closeCart} />
      <aside className="cart-drawer" role="dialog" aria-modal="true" aria-labelledby="cart-title">
        <div className="drawer-header">
          <div>
            <span className="eyebrow">انتخاب‌های شما</span>
            <h2 id="cart-title">سبد خرید</h2>
          </div>
          <button ref={closeButtonRef} className="close-button" type="button" onClick={closeCart} aria-label="بستن">
            ×
          </button>
        </div>

        {cart.length === 0 ? (
          <div className="empty-cart">
            <span className="empty-cart-icon">○</span>
            <h3>سبد شما خالی است</h3>
            <p>فریم مورد علاقه‌تان را از کلکسیون انتخاب کنید.</p>
            <button className="button button-light" type="button" onClick={closeCart}>مشاهده کلکسیون</button>
          </div>
        ) : (
          <>
            <div className="cart-lines">
              {cart.map((item) => (
                <div className="cart-line" key={`${item.product.id}-${item.selectedColor.name}`}>
                  <div className="cart-line-image">
                    <ProductImage src={item.product.images[0]} alt={item.product.name} productName={item.product.name} fill sizes="88px" />
                  </div>
                  <div className="cart-line-details">
                    <div className="cart-line-topline">
                      <div>
                        <h3>{item.product.name}</h3>
                        <span className="cart-color"><i style={{ backgroundColor: item.selectedColor.value }} />{item.selectedColor.name}</span>
                      </div>
                      <button className="remove-button" type="button" onClick={() => removeItem(item.product.id, item.selectedColor)}>حذف</button>
                    </div>
                    <div className="cart-line-bottomline">
                      <div className="quantity-control" aria-label={`تعداد ${item.product.name}`}>
                        <button type="button" onClick={() => updateQuantity(item.product.id, item.selectedColor, item.quantity - 1)} aria-label="کم کردن">−</button>
                        <span>{item.quantity}</span>
                        <button type="button" onClick={() => updateQuantity(item.product.id, item.selectedColor, item.quantity + 1)} aria-label="زیاد کردن">+</button>
                      </div>
                      <strong>{formatPrice(item.product.price * item.quantity)}</strong>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <div className="drawer-summary">
              <div className="summary-row"><span>تعداد کالا</span><strong>{new Intl.NumberFormat("fa-IR").format(totalItems)}</strong></div>
              <div className="summary-row total-row"><span>مجموع</span><strong>{formatPrice(totalPrice)}</strong></div>
              <button className="button button-light full-button" type="button" onClick={() => setCheckoutMessage("پرداخت آنلاین در نسخه نمایشی فعال نیست.")}>ادامه به پرداخت</button>
              {checkoutMessage && <p className="drawer-message" role="status">{checkoutMessage}</p>}
              <button className="clear-button" type="button" onClick={clearCart}>پاک کردن سبد</button>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
