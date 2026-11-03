"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { categoryLabels, products } from "@/data/products";
import type { Product, ProductCategory } from "@/types";
import ProductImage from "@/components/ProductImage";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUpRight } from "@phosphor-icons/react";

type HeroSlide = {
  product: Product;
  headline: string;
  detail: string;
};
const heroSlides: HeroSlide[] = [
  { product: products[0], headline: "جزئیاتی که نگاه را عوض می‌کنند", detail: "خطوطی آرام با شیشه‌های دودی" },
  { product: products[1], headline: "شفافیت، در فرم روزمره", detail: "سیلوئتی سبک برای نگاه‌های تازه" },
  { product: products[2], headline: "خطوط نقره‌ای؛ حضوری آرام", detail: "فرمی کشیده با پل فلزی ظریف" },
  { product: products[3], headline: "فرم متعادل، برای هر روز", detail: "حجمی کنترل‌شده و پل نرم" },
  { product: products[4], headline: "نسخه‌ای محدود برای شب‌های آرام", detail: "عدسی‌هایی مه‌آلود در فرمی متمایز" },
  { product: products[5], headline: "رنگی خاکی؛ حضوری ماندگار", detail: "گوشه‌هایی نرم برای مجموعه‌ای بی‌زمان" },
];
const motionQuery = "(prefers-reduced-motion: reduce)";

function subscribeToMotionPreference(onChange: () => void): () => void {
  if (typeof window === "undefined" || !window.matchMedia) return () => undefined;
  const mediaQuery = window.matchMedia(motionQuery);
  mediaQuery.addEventListener("change", onChange);
  return () => mediaQuery.removeEventListener("change", onChange);
}

function getMotionPreference(): boolean {
  return typeof window !== "undefined" && Boolean(window.matchMedia?.(motionQuery).matches);
}

function getServerMotionPreference(): boolean {
  return false;
}
function formatPrice(price: number): string {
  return `${new Intl.NumberFormat("fa-IR").format(price)} تومان`;
}

export default function HeroSlideshow({ selectedCategory = "all" }: { selectedCategory?: ProductCategory | "all" }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const prefersReducedMotion = useSyncExternalStore(
    subscribeToMotionPreference,
    getMotionPreference,
    getServerMotionPreference,
  );
  const visibleSlides = selectedCategory === "all"
    ? heroSlides
    : heroSlides.filter((slide) => slide.product.category === selectedCategory);
  const currentIndex = activeIndex % visibleSlides.length;

  const goToSlide = useCallback((index: number) => {
    setActiveIndex((index + visibleSlides.length) % visibleSlides.length);
  }, [visibleSlides.length]);

  const goToNext = useCallback(() => {
    setActiveIndex((index) => (index + 1) % visibleSlides.length);
  }, [visibleSlides.length]);

  const goToPrevious = useCallback(() => {
    setActiveIndex((index) => (index - 1 + visibleSlides.length) % visibleSlides.length);
  }, [visibleSlides.length]);

  useEffect(() => {
    if (prefersReducedMotion || isHovered || isFocused) return;

    const timer = window.setInterval(goToNext, 6500);
    return () => window.clearInterval(timer);
  }, [goToNext, isFocused, isHovered, prefersReducedMotion]);

  return (
    <section
      className={`hero hero-slideshow shell ${prefersReducedMotion ? "reduced-motion" : ""}`}
      aria-label="نمایش محصولات منتخب ناوا"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onFocus={() => setIsFocused(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setIsFocused(false);
      }}
    >
      <div className="hero-viewport" aria-live="polite">
        {visibleSlides.map((slide, index) => {
          const isActive = index === currentIndex;
          return (
            <div
              className={`hero-slide ${isActive ? "is-active" : ""}`}
              key={slide.product.id}
              aria-hidden={!isActive}
            >
              <ProductImage
                className="hero-slide-image"
                src={slide.product.images[0]}
                alt={`${slide.product.name}، مجموعه ناوا`}
                productName={slide.product.name}
                fill
                priority={index === 0}
                sizes="(max-width: 850px) 100vw, min(1280px, calc(100vw - 48px))"
              />
              <Link className="hero-slide-image-link" href={`/product/${slide.product.slug}`} aria-label={`مشاهده تصویر ${slide.product.name}`} />
              <span className="hero-slide-overlay" />
              {isActive && (
                <span className="hero-slide-content">
                  <span className="hero-kicker">{categoryLabels[slide.product.category]} / مجموعه ناوا</span>
                  <strong className="hero-slide-headline">{slide.headline}</strong>
                  <span className="hero-slide-detail">{slide.detail}</span>
                  <span className="hero-slide-product">فریم / {slide.product.name}</span>
                  <span className="hero-slide-price">{formatPrice(slide.product.price)}</span>
                <Link className="button button-light hero-slide-cta" href={`/product/${slide.product.slug}`}>مشاهده محصول <ArrowUpRight size={18} weight="regular" aria-hidden="true" /></Link>
                </span>
              )}
            </div>
          );
        })}
      </div>

      <div className="hero-actions hero-static-actions">
        <a className="text-link" href="#collection">مشاهده کلکسیون <ArrowUpRight size={16} weight="regular" aria-hidden="true" /></a>
        <a className="text-link" href="#contact">تماس با ما <ArrowUpRight size={16} weight="regular" aria-hidden="true" /></a>
        <a className="text-link" href="#try-on">تست مجازی هوشمند <ArrowUpRight size={16} weight="regular" aria-hidden="true" /></a>
      </div>

      <div className="hero-caption"><span>استودیو فریم / ۱۴۰۳</span><span>{String(currentIndex + 1).padStart(2, "0")} / {String(visibleSlides.length).padStart(2, "0")}</span></div>

      <div className="hero-controls" aria-label="کنترل اسلایدها">
        <button className="hero-arrow" type="button" onClick={goToPrevious} aria-label="اسلاید قبلی"><ArrowLeft size={18} weight="regular" aria-hidden="true" /></button>
        <div className="hero-indicators">
          {visibleSlides.map((slide, index) => (
            <button
              className={`hero-indicator ${index === currentIndex ? "is-active" : ""}`}
              type="button"
              key={slide.product.id}
              onClick={() => goToSlide(index)}
              aria-label={`نمایش ${slide.product.name}`}
              aria-current={index === currentIndex ? "true" : undefined}
            />
          ))}
        </div>
        <button className="hero-arrow" type="button" onClick={goToNext} aria-label="اسلاید بعدی"><ArrowRight size={18} weight="regular" aria-hidden="true" /></button>
      </div>

      <div className="hero-scroll">پایین بروید <ArrowDown size={16} weight="regular" aria-hidden="true" /></div>
    </section>
  );
}
