"use client";

import Image from "next/image";
import { ArrowLeft, ArrowRight, ArrowUpRight, Pause, Play } from "@phosphor-icons/react";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type FocusEvent, type KeyboardEvent, type PointerEvent } from "react";
import { heroSlides, type HeroVisual } from "@/data/heroSlides";

const motionQuery = "(prefers-reduced-motion: reduce)";
const AUTOPLAY_INTERVAL = 7000;
const SWIPE_THRESHOLD = 46;

function subscribeToMotionPreference(onChange: () => void) {
  if (typeof window === "undefined" || !window.matchMedia) return () => undefined;
  const mediaQuery = window.matchMedia(motionQuery);
  mediaQuery.addEventListener("change", onChange);
  return () => mediaQuery.removeEventListener("change", onChange);
}

function getMotionSnapshot() {
  return typeof window !== "undefined" && Boolean(window.matchMedia?.(motionQuery).matches);
}

const persianDigits = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"];

function toPersianDigits(value: number) {
  return String(value)
    .split("")
    .map((digit) => persianDigits[Number(digit)] ?? digit)
    .join("");
}

function CampaignVisual({ visual, slideIndex }: { visual: HeroVisual; slideIndex: number }) {
  const isLeadSlide = slideIndex === 0;
  const isPriorityVisual = Boolean(visual.priority);
  const style = {
    "--visual-left": visual.left,
    "--visual-top": visual.top,
    "--visual-size": visual.size,
    "--visual-rotate": `${visual.rotate}deg`,
    "--visual-z": visual.z,
  } as CSSProperties;

  return (
    <div className="campaign-visual-item" style={style}>
      <Image
        className="campaign-visual-image"
        src={visual.src}
        alt={visual.alt}
        width={visual.width}
        height={visual.height}
        sizes="(max-width: 850px) 50vw, 24vw"
        loading={isLeadSlide || isPriorityVisual ? "eager" : "lazy"}
        fetchPriority={isLeadSlide && isPriorityVisual ? "high" : "low"}
        decoding="async"
        draggable={false}
        style={{ animationDelay: `${-slideIndex * 0.4 - visual.z * 0.6}s` }}
      />
    </div>
  );
}

export default function HeroSlider() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [autoPlay, setAutoPlay] = useState(true);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [pageVisible, setPageVisible] = useState(true);
  const pointerStart = useRef<{ x: number; y: number } | null>(null);
  const reducedMotion = useSyncExternalStore(subscribeToMotionPreference, getMotionSnapshot, () => false);
  const total = heroSlides.length;

  const goTo = useCallback(
    (index: number) => {
      setActiveIndex(((index % total) + total) % total);
      setAutoPlay(false);
    },
    [total],
  );

  const goNext = useCallback(() => {
    setActiveIndex((index) => (index + 1) % total);
    setAutoPlay(false);
  }, [total]);

  const goPrevious = useCallback(() => {
    setActiveIndex((index) => (index - 1 + total) % total);
    setAutoPlay(false);
  }, [total]);

  useEffect(() => {
    const syncVisibility = () => setPageVisible(document.visibilityState === "visible");
    document.addEventListener("visibilitychange", syncVisibility);
    return () => document.removeEventListener("visibilitychange", syncVisibility);
  }, []);

  const autoplayRunning = autoPlay && !reducedMotion && !hovered && !focused && pageVisible;

  useEffect(() => {
    if (!autoplayRunning) return;
    const timer = window.setInterval(() => {
      setActiveIndex((index) => (index + 1) % total);
    }, AUTOPLAY_INTERVAL);
    return () => window.clearInterval(timer);
  }, [autoplayRunning, total]);

  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      goNext();
      return;
    }
    if (event.key === "ArrowRight") {
      event.preventDefault();
      goPrevious();
    }
  };

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    const target = event.target as HTMLElement;
    if (target.closest("a, button")) return;
    pointerStart.current = { x: event.clientX, y: event.clientY };
  };

  const handlePointerUp = (event: PointerEvent<HTMLDivElement>) => {
    const start = pointerStart.current;
    pointerStart.current = null;
    if (!start) return;
    const deltaX = event.clientX - start.x;
    const deltaY = event.clientY - start.y;
    if (Math.abs(deltaX) < SWIPE_THRESHOLD || Math.abs(deltaX) < Math.abs(deltaY) * 1.15) return;
    if (deltaX < 0) goNext();
    else goPrevious();
  };

  const handleFocusCapture = () => setFocused(true);
  const handleBlurCapture = (event: FocusEvent<HTMLElement>) => {
    const nextTarget = event.relatedTarget as Node | null;
    if (!nextTarget || !event.currentTarget.contains(nextTarget)) setFocused(false);
  };

  const activeSlide = heroSlides[activeIndex];
  const autoplayActive = autoPlay && !reducedMotion;

  return (
    <section
      className="hero-campaign"
      aria-label="کمپین‌های عینک ONYX SHOP"
      aria-roledescription="اسلایدر"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocusCapture={handleFocusCapture}
      onBlurCapture={handleBlurCapture}
      onKeyDown={handleKeyDown}
    >
      <div className="campaign-shell shell">
        <div
          className="campaign-viewport"
          onPointerDown={handlePointerDown}
          onPointerUp={handlePointerUp}
          onPointerCancel={() => {
            pointerStart.current = null;
          }}
        >
          {heroSlides.map((slide, slideIndex) => {
            const isActive = slideIndex === activeIndex;
            return (
              <article
                className={`campaign-slide${isActive ? " is-active" : ""}`}
                key={slide.id}
                aria-hidden={!isActive}
                inert={!isActive}
                aria-roledescription="اسلاید"
                aria-label={`${toPersianDigits(slideIndex + 1)} از ${toPersianDigits(total)} — ${slide.label}`}
              >
                <div className="campaign-copy">
                  <span className="campaign-label">{slide.label}</span>
                  <h1 className="campaign-title">
                    <span>{slide.title}</span>
                    <em>{slide.titleAccent}</em>
                  </h1>
                  <p className="campaign-description">{slide.description}</p>
                  <div className="campaign-actions">
                    <a className="button button-light" href={slide.primaryCta.href}>
                      {slide.primaryCta.label}
                      <ArrowUpRight size={18} weight="regular" aria-hidden="true" />
                    </a>
                    {slide.secondaryCta && (
                      <a className="campaign-secondary" href={slide.secondaryCta.href}>
                        {slide.secondaryCta.label}
                        <ArrowUpRight size={15} weight="regular" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                </div>

                <div className="campaign-visual">
                  <div className="campaign-visual-arch" aria-hidden="true" />
                  <div className="campaign-visual-floor" aria-hidden="true" />
                  {slide.visuals.map((visual) => (
                    <CampaignVisual key={`${slide.id}-${visual.id}`} visual={visual} slideIndex={slideIndex} />
                  ))}
                  <div className="campaign-visual-foot" aria-hidden="true">
                    <span>{slide.visualLabel}</span>
                    <span>{slide.indexLabel}</span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        <p className="sr-only" aria-live={autoplayRunning ? "off" : "polite"}>
          {`${activeSlide.label} — ${activeSlide.title} ${activeSlide.titleAccent}`}
        </p>

        <div className="campaign-controls">
          <div className="campaign-progress">
            <span className="campaign-counter" aria-hidden="true">
              <b>{toPersianDigits(activeIndex + 1)}</b>
              <span>/ {toPersianDigits(total)}</span>
            </span>
            <div className="campaign-indicators" aria-label="انتخاب اسلاید">
              {heroSlides.map((slide, index) => (
                <button
                  type="button"
                  key={slide.id}
                  className={`campaign-indicator${index === activeIndex ? " is-active" : ""}`}
                  onClick={() => goTo(index)}
                  aria-label={`نمایش ${slide.label}`}
                  aria-current={index === activeIndex ? "true" : undefined}
                >
                  <span />
                </button>
              ))}
            </div>
          </div>

          <div className="campaign-nav">
            <button type="button" className="campaign-arrow" onClick={goPrevious} aria-label="اسلاید قبلی">
              <ArrowRight size={18} weight="regular" aria-hidden="true" />
            </button>
            <button type="button" className="campaign-arrow" onClick={goNext} aria-label="اسلاید بعدی">
              <ArrowLeft size={18} weight="regular" aria-hidden="true" />
            </button>
            <button
              type="button"
              className="campaign-autoplay"
              onClick={() => {
                setAutoPlay((value) => !value);
                setFocused(false);
              }}
              disabled={reducedMotion}
              aria-label={autoplayActive ? "توقف پخش خودکار" : "پخش خودکار"}
              aria-pressed={autoplayActive}
            >
              {autoplayActive ? <Pause size={14} weight="regular" aria-hidden="true" /> : <Play size={14} weight="regular" aria-hidden="true" />}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}