"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowDown } from "@phosphor-icons/react";
import { heroCampaign } from "@/data/heroCampaign";
import type { BrandVideoConfig } from "@/types/admin";

export default function HeroVideoPlayer({ video }: { video: BrandVideoConfig }) {
  const sectionRef = useRef<HTMLElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const pausedByScroll = useRef(false);
  const [hasError, setHasError] = useState(false);
  const [posterFailed, setPosterFailed] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const query = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    if (!query) return;
    const sync = () => setReducedMotion(query.matches);
    sync();
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (reducedMotion) {
      videoRef.current?.pause();
      sectionRef.current?.style.setProperty("--hero-recede", "0");
    }
  }, [reducedMotion]);

  useEffect(() => {
    if (reducedMotion) return;
    let frame = 0;
    const onScroll = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        const progress = Math.min(window.scrollY / Math.max(window.innerHeight, 1), 1);
        sectionRef.current?.style.setProperty("--hero-recede", progress.toFixed(3));
        const video = videoRef.current;
        if (!video) return;
        if (progress > 0.9 && !video.paused) {
          video.pause();
          pausedByScroll.current = true;
        } else if (progress < 0.9 && pausedByScroll.current && !reducedMotion) {
          pausedByScroll.current = false;
          void video.play().catch(() => undefined);
        }
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [reducedMotion]);

  const showVideo = video.enabled && !hasError && Boolean(video.videoUrl);
  const customPoster = Boolean(video.posterUrl) && video.posterUrl !== heroCampaign.desktopPoster;
  const desktopPoster = video.posterUrl || heroCampaign.desktopPoster;
  const mobilePoster = customPoster ? desktopPoster : heroCampaign.mobilePoster;
  const showPicture = !showVideo && !posterFailed;

  return (
    <section className="hero-campaign" ref={sectionRef} aria-label={`کمپین ${video.title}`}>
      <div className="hero-campaign-media">
        {showVideo ? (
          <video
            ref={videoRef}
            className="hero-campaign-video"
            src={video.videoUrl}
            poster={desktopPoster}
            autoPlay
            muted
            loop
            playsInline
            preload="auto"
            aria-hidden="true"
            onError={() => setHasError(true)}
          />
        ) : null}

        {showPicture ? (
          <picture className="hero-campaign-picture">
            <source media="(max-width: 480px)" srcSet={mobilePoster} />
            {/* eslint-disable-next-line @next/next/no-img-element -- art-directed hero LCP image */}
            <img
              className="hero-campaign-poster"
              src={desktopPoster}
              alt=""
              aria-hidden="true"
              fetchPriority="high"
              decoding="async"
              onError={() => setPosterFailed(true)}
            />
          </picture>
        ) : null}
      </div>
      <div className="hero-campaign-overlay" aria-hidden="true" />

      <div className="hero-campaign-content shell">
        <span className="eyebrow" dir="ltr">
          SEE THE DIFFERENCE
        </span>
        <h1>{video.title}</h1>
        <p>{video.description}</p>
        <div className="hero-campaign-actions">
          <a className="button button-gold" href="#collection">
            مشاهده محصولات
            <ArrowDown size={18} weight="regular" aria-hidden="true" />
          </a>
        </div>
      </div>

      <div className="hero-campaign-pagination" aria-hidden="true">
        <span className="hero-page-current">۰۱</span>
        <span className="hero-page-rule" />
        <span className="hero-page-total">۰۳</span>
      </div>

      <div className="hero-campaign-foot shell" aria-hidden="true">
        <span>استودیو فریم / ۱۴۰۴</span>
        <span>برای دیدن کلکسیون اسکرول کنید</span>
      </div>
    </section>
  );
}
