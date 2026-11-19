"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "@phosphor-icons/react";

type BrandVideoPlayerProps = {
  src: string;
  poster: string;
  title: string;
};

export default function BrandVideoPlayer({ src, poster, title }: BrandVideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [userPaused, setUserPaused] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    const observer = new IntersectionObserver(
      ([entry]) => {
        const visible = entry.isIntersecting && !document.hidden;
        if (visible && !userPaused && !reduceMotion) {
          void video.play().catch(() => undefined);
        } else if (!visible || userPaused || reduceMotion) {
          video.pause();
        }
      },
      { threshold: 0.45 },
    );
    observer.observe(video);
    return () => observer.disconnect();
  }, [userPaused]);

  const toggle = async () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      setUserPaused(false);
      try {
        await video.play();
      } catch {
        setHasError(true);
      }
    } else {
      setUserPaused(true);
      video.pause();
    }
  };

  return (
    <div className="brand-video-poster">
      <video
        ref={videoRef}
        className="brand-video-player"
        src={src}
        poster={poster}
        muted
        playsInline
        loop
        preload="metadata"
        aria-label={title}
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onError={() => setHasError(true)}
      />
      <button
        className="video-play-button"
        type="button"
        onClick={() => void toggle()}
        aria-label={isPlaying ? "توقف ویدیو" : "پخش ویدیو"}
      >
        {isPlaying ? <Pause size={18} weight="fill" aria-hidden="true" /> : <Play size={18} weight="fill" aria-hidden="true" />}
      </button>
      {hasError && <span className="video-empty-state">پخش ویدیو در این مرورگر ممکن نیست.</span>}
    </div>
  );
}