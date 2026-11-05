"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { getProductBySlug } from "@/services/catalog";
import { Camera, ImageSquare, Stop } from "@phosphor-icons/react";

type Mode = "idle" | "starting" | "camera" | "photo" | "denied";

function FrameOverlay({ scale, offsetY }: { scale: number; offsetY: number }) {
  return (
    <svg
      className="tryon-overlay"
      style={{ width: `${scale}%`, top: `${offsetY}%` }}
      viewBox="0 0 320 110"
      fill="none"
      aria-hidden="true"
    >
      <g stroke="#2a2c2a" strokeWidth="6" strokeLinecap="round" opacity="0.92">
        <rect x="18" y="26" width="112" height="62" rx="26" />
        <rect x="190" y="26" width="112" height="62" rx="26" />
        <path d="M130 40 Q160 24 190 40" />
        <path d="M18 40 L4 34" />
        <path d="M302 40 L316 34" />
      </g>
      <g stroke="#c2a878" strokeWidth="3" fill="rgba(40,42,40,0.28)">
        <rect x="30" y="36" width="88" height="42" rx="19" />
        <rect x="202" y="36" width="88" height="42" rx="19" />
      </g>
      <rect x="146" y="34" width="28" height="5" rx="2.5" fill="#c2a878" />
    </svg>
  );
}

export default function TryOnStudio() {
  const router = useRouter();
  const productSlug = useSearchParams().get("product");
  const product = productSlug ? getProductBySlug(productSlug) : undefined;
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [mode, setMode] = useState<Mode>("idle");
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [scale, setScale] = useState(52);
  const [offsetY, setOffsetY] = useState(38);

  const stopCamera = () => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  };

  useEffect(() => stopCamera, []);

  const startCamera = async () => {
    setError("");
    setMode("starting");
    try {
      // بعضی مرورگرها بدون پاسخ رها می‌کنند؛ پس از ۶ ثانیه پیام راهنما نشان بده.
      const stream = await Promise.race([
        navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" } }),
        new Promise<never>((_, reject) => setTimeout(() => reject(new Error("timeout")), 6000)),
      ]);
      stopCamera();
      streamRef.current = stream;
      setPhotoUrl(null);
      setMode("camera");
      if (videoRef.current) videoRef.current.srcObject = stream;
    } catch {
      setMode("denied");
      setError("دسترسی به دوربین ممکن نشد. اجازه مرورگر را بررسی کنید یا یک عکس آپلود کنید.");
    }
  };

  const pickPhoto = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    stopCamera();
    setPhotoUrl(URL.createObjectURL(file));
    setMode("photo");
    setError("");
  };

  const reset = () => {
    stopCamera();
    setPhotoUrl(null);
    setMode("idle");
    setError("");
  };

  return (
    <div className="tryon-studio">
      <div className={`tryon-stage ${mode === "idle" ? "is-empty" : ""}`}>
        <video ref={videoRef} className={`tryon-preview ${mode === "camera" ? "is-live" : ""}`} autoPlay muted playsInline aria-label="پیش‌نمایش دوربین" />
        {mode === "photo" && photoUrl && (
          /* eslint-disable-next-line @next/next/no-img-element -- local object URL preview, not optimizable by next/image */
          <img className="tryon-preview" src={photoUrl} alt="عکس انتخابی شما" />
        )}
        {(mode === "camera" || mode === "photo") && <FrameOverlay scale={scale} offsetY={offsetY} />}
        {mode === "idle" && (
          <div className="tryon-placeholder">
            <span className="tryon-placeholder-mark">N</span>
            <p>برای شروع، دوربین را روشن کنید یا یک عکس از چهره‌تان آپلود کنید.</p>
          </div>
        )}
        {mode === "camera" && <button className="tryon-stop" type="button" onClick={reset}><Stop size={18} weight="fill" aria-hidden="true" /> پایان پیش‌نمایش</button>}
      </div>

      <div className="tryon-controls">
        <div className="tryon-actions">
          <button className="button button-light" type="button" onClick={startCamera} disabled={mode === "starting"}>
            <Camera size={18} weight="regular" aria-hidden="true" /> {mode === "starting" ? "در حال دسترسی به دوربین…" : "روشن کردن دوربین"}
          </button>
          <label className="button button-outline">
            <ImageSquare size={18} weight="regular" aria-hidden="true" /> آپلود عکس
            <input type="file" accept="image/*" onChange={pickPhoto} className="sr-only" aria-label="انتخاب عکس از دستگاه" />
          </label>
          {product && (
            <button className="text-link" type="button" onClick={() => router.push(`/product/${product.slug}`)}>
              بازگشت به {product.name}
            </button>
          )}
        </div>

        {(mode === "camera" || mode === "photo") && (
          <div className="tryon-sliders">
            <label className="field"><span>اندازه فریم</span><input type="range" min={34} max={80} value={scale} onChange={(event) => setScale(Number(event.target.value))} /></label>
            <label className="field"><span>جای عمودی</span><input type="range" min={10} max={70} value={offsetY} onChange={(event) => setOffsetY(Number(event.target.value))} /></label>
          </div>
        )}

        {error && <p className="form-error" role="alert">{error}</p>}
        <p className="demo-note">نسخه نمایشی: فریم به‌صورت دستی روی تصویر قرار می‌گیرد و تشخیص چهره هوشمند در فاز بعد اضافه می‌شود. هیچ تصویری ذخیره یا ارسال نمی‌شود.</p>
      </div>
    </div>
  );
}
