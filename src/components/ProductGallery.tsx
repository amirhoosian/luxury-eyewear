"use client";

import { useState } from "react";
import ProductImage from "@/components/ProductImage";

export default function ProductGallery({ images, name }: { images: string[]; name: string }) {
  const [selected, setSelected] = useState(0);

  if (images.length === 0) {
    return (
      <div className="product-gallery">
        <div className="product-main-image">
          <span className="card-image-empty" aria-hidden="true">O</span>
        </div>
        <p className="muted-note">تصویر این فریم هنوز بارگذاری نشده است.</p>
      </div>
    );
  }

  return (
    <div className="product-gallery">
      <div className="product-main-image">
        <ProductImage src={images[Math.min(selected, images.length - 1)]} alt={name} productName={name} fill priority sizes="(max-width: 800px) 100vw, 58vw" />
      </div>
      {images.length > 1 && (
        <div className="thumbnail-row">
          {images.map((image, index) => (
            <button
              className={`thumbnail ${selected === index ? "selected" : ""}`}
              type="button"
              key={`${image}-${index}`}
              onClick={() => setSelected(index)}
              aria-label={`نمایش تصویر ${index + 1}`}
              aria-pressed={selected === index}
            >
              <ProductImage src={image} alt="" productName={name} fill sizes="88px" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
