"use client";

import Link from "next/link";
import { useState } from "react";
import { useCart } from "@/context/CartContext";
import { categoryLabels } from "@/data/products";
import type { Product } from "@/types";
import ProductImage from "@/components/ProductImage";
import { ArrowUpRight, Minus, Plus } from "@phosphor-icons/react";

function formatPrice(price: number): string {
  return `${new Intl.NumberFormat("fa-IR").format(price)} تومان`;
}

export default function ProductDetails({ product }: { product: Product }) {
  const { addItem } = useCart();
  const [selectedImage, setSelectedImage] = useState(0);
  const [selectedColor, setSelectedColor] = useState(product.availableColors[0]);
  const [quantity, setQuantity] = useState(1);
  const [feedback, setFeedback] = useState("");

  const addToCart = () => {
    addItem(product, selectedColor, quantity);
    setFeedback("به سبد خرید شما اضافه شد.");
  };

  return (
    <main className="product-page shell">
      <div className="breadcrumbs"><Link href="/">خانه</Link><span>/</span><span>{categoryLabels[product.category]}</span><span>/</span><strong>{product.name}</strong></div>
      <div className="product-layout">
        <div className="product-gallery">
          <div className="product-main-image">
            <ProductImage src={product.images[selectedImage]} alt={product.name} productName={product.name} fill priority sizes="(max-width: 800px) 100vw, 58vw" />
          </div>
          <div className="thumbnail-row">
            {product.images.map((image, index) => (
              <button className={`thumbnail ${selectedImage === index ? "selected" : ""}`} type="button" key={image} onClick={() => setSelectedImage(index)} aria-label={`نمایش تصویر ${index + 1}`}>
                <ProductImage src={image} alt="" productName={product.name} fill sizes="88px" />
              </button>
            ))}
          </div>
        </div>
        <div className="product-info">
          <span className="eyebrow">{categoryLabels[product.category]} / ناوا</span>
          <h1>{product.name}</h1>
          <p className="product-price">{formatPrice(product.price)}</p>
          <p className="product-description">{product.description}</p>
          <div className="detail-rule" />
          <div className="choice-block">
            <div className="choice-label"><span>رنگ فریم</span><strong>{selectedColor.name}</strong></div>
            <div className="color-options">
              {product.availableColors.map((color) => (
                <button className={`color-option ${selectedColor.name === color.name ? "selected" : ""}`} type="button" key={color.name} onClick={() => setSelectedColor(color)} aria-label={`انتخاب رنگ ${color.name}`} aria-pressed={selectedColor.name === color.name}>
                  <i style={{ backgroundColor: color.value }} />
                </button>
              ))}
            </div>
          </div>
          <div className="purchase-row">
            <div className="quantity-control large-control" aria-label="تعداد">
              <button type="button" onClick={() => setQuantity((current) => Math.max(1, current - 1))} aria-label="کم کردن"><Minus size={15} weight="regular" aria-hidden="true" /></button>
              <span>{quantity}</span>
              <button type="button" onClick={() => setQuantity((current) => current + 1)} aria-label="زیاد کردن"><Plus size={15} weight="regular" aria-hidden="true" /></button>
            </div>
            <button className="button button-light add-button" type="button" onClick={addToCart}>افزودن به سبد</button>
          </div>
          {feedback && <p className="success-message" role="status">{feedback}</p>}
          <button className="try-on-button" type="button" onClick={() => setFeedback("تست زنده به‌زودی در ناوا فعال می‌شود.")}>تست زنده روی صورت <ArrowUpRight size={19} weight="regular" aria-hidden="true" /></button>
          <div className="specifications">
            <span className="eyebrow">اندازه‌ها / میلی‌متر</span>
            <div className="spec-grid">
              <div><strong>{product.dimensions.frameWidth}</strong><span>عرض فریم</span></div>
              <div><strong>{product.dimensions.bridgeWidth}</strong><span>عرض پل</span></div>
              <div><strong>{product.dimensions.templeLength}</strong><span>طول دسته</span></div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
