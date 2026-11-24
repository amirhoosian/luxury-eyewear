"use client";

import Link from "next/link";
import { useState } from "react";
import { useCart } from "@/context/CartContext";
import type { Product } from "@/types";
import { Minus, Plus, ArrowUpRight } from "@phosphor-icons/react";
import { toPersianDigits } from "@/utils/format";

export default function PurchasePanel({ product }: { product: Product }) {
  const { addItem } = useCart();
  const [selectedVariant, setSelectedVariant] = useState<number | null>(product.availableColors[0]?.variantId ?? null);
  const [quantity, setQuantity] = useState(1);
  const [feedback, setFeedback] = useState<{ kind: "error" | "success"; text: string } | null>(null);
  const [isAdding, setIsAdding] = useState(false);

  const addToCart = async () => {
    setIsAdding(true);
    setFeedback(null);
    const color = product.availableColors.find((option) => option.variantId === selectedVariant) ?? null;
    try {
      await addItem(product, color, quantity);
      setFeedback({ kind: "success", text: "به سبد خرید شما اضافه شد." });
    } catch {
      setFeedback({ kind: "error", text: "افزودن به سبد ممکن نشد. دوباره تلاش کنید." });
    }
    setIsAdding(false);
  };

  return (
    <>
      {product.availableColors.length > 0 && (
        <div className="choice-block">
          <div className="choice-label"><span>گزینه فریم</span><strong>{product.availableColors.find((option) => option.variantId === selectedVariant)?.name}</strong></div>
          <div className="color-options">
            {product.availableColors.map((color) => (
              <button
                className={`color-option ${selectedVariant === color.variantId ? "selected" : ""}`}
                type="button"
                key={color.variantId ?? color.name}
                onClick={() => setSelectedVariant(color.variantId ?? null)}
                aria-label={`انتخاب ${color.name}`}
                aria-pressed={selectedVariant === color.variantId}
              >
                <i style={{ backgroundColor: color.value }} />
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="purchase-row">
        <div className="quantity-control large-control" aria-label="تعداد">
          <button type="button" onClick={() => setQuantity((current) => Math.max(1, current - 1))} aria-label="کم کردن"><Minus size={15} weight="regular" aria-hidden="true" /></button>
          <span>{toPersianDigits(quantity)}</span>
          <button type="button" onClick={() => setQuantity((current) => Math.min(99, current + 1))} aria-label="زیاد کردن"><Plus size={15} weight="regular" aria-hidden="true" /></button>
        </div>
        <button className="button button-light add-button" type="button" onClick={() => void addToCart()} disabled={!product.inStock || isAdding}>
          {isAdding ? "در حال افزودن…" : product.inStock ? "افزودن به سبد" : "ناموجود"}
        </button>
      </div>
      {feedback && <p className={feedback.kind === "error" ? "form-error" : "success-message"} role={feedback.kind === "error" ? "alert" : "status"}>{feedback.text}</p>}
      <Link className="try-on-button" href={`/try-on?product=${product.slug}&name=${encodeURIComponent(product.name)}`}>تست مجازی — به‌زودی <ArrowUpRight size={19} weight="regular" aria-hidden="true" /></Link>
    </>
  );
}
