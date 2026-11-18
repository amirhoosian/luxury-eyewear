"use client";

import dynamic from "next/dynamic";
import { Component, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { useAppearance } from "@/context/AppearanceContext";

const EyewearStage = dynamic(() => import("./EyewearStage"), { ssr: false });

const motionQuery = "(prefers-reduced-motion: reduce)";
const compactQuery = "(max-width: 850px)";
const noopSubscribe = () => () => undefined;

function subscribeToMediaQuery(query: string, onChange: () => void): () => void {
  if (typeof window === "undefined" || !window.matchMedia) return () => undefined;
  const mediaQuery = window.matchMedia(query);
  mediaQuery.addEventListener("change", onChange);
  return () => mediaQuery.removeEventListener("change", onChange);
}

function getSnapshotFor(query: string): boolean {
  return typeof window !== "undefined" && Boolean(window.matchMedia?.(query).matches);
}

function subscribeToMotionPreference(onChange: () => void): () => void {
  return subscribeToMediaQuery(motionQuery, onChange);
}

function subscribeToCompact(onChange: () => void): () => void {
  return subscribeToMediaQuery(compactQuery, onChange);
}

let webglSupport: boolean | null = null;

function supportsWebGL(): boolean {
  try {
    const hasInterface = "WebGL2RenderingContext" in window || "WebGLRenderingContext" in window;
    if (!hasInterface) return false;
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") ?? canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

function getWebGLSupport(): boolean {
  if (webglSupport === null) webglSupport = supportsWebGL();
  return webglSupport;
}

class SceneBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

export default function Hero3D() {
  const { theme } = useAppearance();
  const stage = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [active, setActive] = useState(true);
  const webglAvailable = useSyncExternalStore(noopSubscribe, getWebGLSupport, () => false);
  const compact = useSyncExternalStore(subscribeToCompact, () => getSnapshotFor(compactQuery), () => false);
  const prefersReducedMotion = useSyncExternalStore(subscribeToMotionPreference, () => getSnapshotFor(motionQuery), () => false);

  useEffect(() => {
    if (!webglAvailable || !stage.current || typeof IntersectionObserver === "undefined") return;
    let inView = true;
    let visible = true;
    const sync = () => setActive(inView && visible);
    const observer = new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting;
        sync();
      },
      { threshold: 0 },
    );
    observer.observe(stage.current);
    const onVisibility = () => {
      visible = document.visibilityState === "visible";
      sync();
    };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("resize", sync);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("resize", sync);
    };
  }, [webglAvailable]);

  return (
    <div className={`hero-stage${ready ? " is-ready" : ""}`} ref={stage}>
      {/* eslint-disable-next-line @next/next/no-img-element -- decorative SVG poster, not optimizable by next/image */}
      <img
        className="hero-stage-poster"
        src="/hero-eyewear-fallback.svg"
        alt={ready ? "" : "طرح گرافیکی عینک آفتابی ONYX SHOP با قاب استیل‌مانند و جزئیات طلایی"}
        aria-hidden={ready || undefined}
        decoding="async"
      />
      {webglAvailable && (
        <div className="hero-stage-canvas">
          <SceneBoundary>
            <EyewearStage
              active={active}
              compact={compact}
              lightTheme={theme === "light"}
              reducedMotion={prefersReducedMotion}
              onReady={() => setReady(true)}
            />
          </SceneBoundary>
        </div>
      )}
    </div>
  );
}
