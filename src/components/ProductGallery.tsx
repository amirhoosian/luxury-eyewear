"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type TouchEvent as ReactTouchEvent } from "react";
import ProductImage from "@/components/ProductImage";
import { ArrowLeft, ArrowRight, X } from "@phosphor-icons/react";
import { toPersianDigits } from "@/utils/format";

type ProductGalleryProps = {
  images: string[];
  name: string;
};

export default function ProductGallery({ images, name }: ProductGalleryProps) {
  const [selected, setSelected] = useState(0);
  const [zoom, setZoom] = useState<{ x: number; y: number } | null>(null);
  const [lightbox, setLightbox] = useState(false);
  const touchStart = useRef<number | null>(null);
  const swiped = useRef(false);

  const go = useCallback(
    (delta: number) => {
      if (images.length < 2) return;
      setSelected((current) => (current + delta + images.length) % images.length);
      setZoom(null);
    },
    [images.length],
  );

  useEffect(() => {
    if (!lightbox) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setLightbox(false);
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        go(1);
      }
      if (event.key === "ArrowRight") {
        event.preventDefault();
        go(-1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightbox, go]);

  useEffect(() => {
    if (!lightbox) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [lightbox]);

  if (images.length === 0) {
    return (
      <div className="product-gallery">
        <div className="product-main-image">
          <span className="card-image-empty" aria-hidden="true">
            O
          </span>
        </div>
        <p className="muted-note">تصویر این فریم هنوز بارگذاری نشده است.</p>
      </div>
    );
  }

  const current = Math.min(selected, images.length - 1);

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "touch" || images.length === 0) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const x = Math.min(100, Math.max(0, ((event.clientX - rect.left) / rect.width) * 100));
    const y = Math.min(100, Math.max(0, ((event.clientY - rect.top) / rect.height) * 100));
    setZoom({ x, y });
  };

  const handleTouchStart = (event: ReactTouchEvent<HTMLDivElement>) => {
    touchStart.current = event.touches[0]?.clientX ?? null;
    swiped.current = false;
  };

  const handleTouchEnd = (event: ReactTouchEvent<HTMLDivElement>) => {
    if (touchStart.current === null) return;
    const delta = (event.changedTouches[0]?.clientX ?? touchStart.current) - touchStart.current;
    if (Math.abs(delta) > 40) {
      swiped.current = true;
      go(delta > 0 ? -1 : 1);
    }
    touchStart.current = null;
  };

  const handleMainClick = () => {
    if (swiped.current) {
      swiped.current = false;
      return;
    }
    setLightbox(true);
  };

  return (
    <div className="product-gallery">
      <div
        className="product-main-image"
        onPointerMove={handlePointerMove}
        onPointerLeave={() => setZoom(null)}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        onClick={handleMainClick}
      >
        <ProductImage
          src={images[current]}
          alt={name}
          productName={name}
          fill
          priority
          sizes="(max-width: 800px) 100vw, 58vw"
        />

        {zoom && (
          <div className="zoom-layer" aria-hidden="true">
            <Image
              src={images[current]}
              alt=""
              fill
              sizes="(max-width: 800px) 100vw, 58vw"
              style={{ transform: "scale(2.2)", transformOrigin: `${zoom.x}% ${zoom.y}%` }}
            />
          </div>
        )}

        {images.length > 1 && (
          <>
            <button
              type="button"
              className="gallery-nav gallery-nav-prev"
              onClick={(event) => {
                event.stopPropagation();
                go(-1);
              }}
              aria-label="تصویر قبلی"
            >
              <ArrowRight size={20} weight="regular" aria-hidden="true" />
            </button>
            <button
              type="button"
              className="gallery-nav gallery-nav-next"
              onClick={(event) => {
                event.stopPropagation();
                go(1);
              }}
              aria-label="تصویر بعدی"
            >
              <ArrowLeft size={20} weight="regular" aria-hidden="true" />
            </button>
          </>
        )}
      </div>

      {images.length > 1 && (
        <div className="thumbnail-row" role="group" aria-label="تصاویر محصول">
          {images.map((image, index) => (
            <button
              className={`thumbnail ${current === index ? "selected" : ""}`}
              type="button"
              key={`${image}-${index}`}
              onClick={() => {
                setSelected(index);
                setZoom(null);
              }}
              aria-label={`نمایش تصویر ${toPersianDigits(index + 1)}`}
              aria-pressed={current === index}
            >
              <ProductImage src={image} alt="" productName={name} fill sizes="88px" />
            </button>
          ))}
        </div>
      )}

      {lightbox && (
        <div
          className="lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={`تصویر ${name}`}
          onClick={() => setLightbox(false)}
        >
          <button
            type="button"
            className="lightbox-close"
            onClick={() => setLightbox(false)}
            aria-label="بستن تصویر"
          >
            <X size={24} weight="regular" aria-hidden="true" />
          </button>

          {images.length > 1 && (
            <>
              <button
                type="button"
                className="lightbox-nav lightbox-prev"
                onClick={(event) => {
                  event.stopPropagation();
                  go(-1);
                }}
                aria-label="تصویر قبلی"
              >
                <ArrowRight size={28} weight="regular" aria-hidden="true" />
              </button>
              <button
                type="button"
                className="lightbox-nav lightbox-next"
                onClick={(event) => {
                  event.stopPropagation();
                  go(1);
                }}
                aria-label="تصویر بعدی"
              >
                <ArrowLeft size={28} weight="regular" aria-hidden="true" />
              </button>
            </>
          )}

          <div className="lightbox-stage" onClick={(event) => event.stopPropagation()}>
            <Image
              src={images[current]}
              alt={name}
              fill
              sizes="90vw"
              style={{ objectFit: "contain" }}
            />
          </div>

          <span className="lightbox-counter">
            {toPersianDigits(current + 1)} / {toPersianDigits(images.length)}
          </span>
        </div>
      )}
    </div>
  );
}