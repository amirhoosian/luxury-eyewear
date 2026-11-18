"use client";

import { useState } from "react";
import { brandVideos, type BrandVideo } from "@/data/content";
import ProductImage from "@/components/ProductImage";
import { Play } from "@phosphor-icons/react";

function VideoPreview({ video }: { video: BrandVideo }) {
  const [isPlaying, setIsPlaying] = useState(false);

  if (isPlaying && video.videoUrl) {
    return <video className="brand-video-player" src={video.videoUrl} poster={video.posterUrl} controls autoPlay aria-label={video.title} />;
  }

  return (
    <div className="brand-video-poster">
      <ProductImage src={video.posterUrl} alt={video.title} fallbackLabel="پوستر ویدئو" productName="استودیو ONYX SHOP" fill sizes="(max-width: 850px) 100vw, 68vw" />
      <button className="video-play-button" type="button" onClick={() => video.videoUrl ? setIsPlaying(true) : undefined} aria-label={video.videoUrl ? `پخش ${video.title}` : "ویدئویی برای پخش موجود نیست"}>
         <Play size={18} weight="fill" aria-hidden="true" />
      </button>
      {!video.videoUrl && <span className="video-empty-state">ویدئوی کمپین به‌زودی اضافه می‌شود</span>}
    </div>
  );
}

export default function BrandVideoSection() {
  const video = brandVideos.find((item) => item.isVisible);

  return (
    <section className="brand-video-section shell" id="brand-film">
      <div className="section-heading brand-video-heading">
        <div><span className="eyebrow">تصویر برند / ONYX SHOP</span><h2>نگاه ما به <em>فرم</em></h2></div>
        <span className="section-index">۰۲ / ۰۳</span>
      </div>
      {video ? (
        <div className="brand-video-layout">
          <VideoPreview video={video} />
          <div className="brand-video-copy"><span className="eyebrow">فیلم کوتاه استودیو</span><h3>{video.title}</h3><p>{video.description}</p><span className="video-meta">۰۱ / روایت ONYX SHOP</span></div>
        </div>
      ) : (
        <div className="brand-video-empty">محتوای ویدئویی برند هنوز منتشر نشده است.</div>
      )}
    </section>
  );
}
