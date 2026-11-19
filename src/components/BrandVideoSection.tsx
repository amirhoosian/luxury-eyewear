import BrandVideoPlayer from "@/components/BrandVideoPlayer";
import { getBrandVideoConfig } from "@/lib/brand-video";

export default async function BrandVideoSection() {
  const video = await getBrandVideoConfig();
  if (!video.enabled) return null;

  return (
    <section className="brand-video-section shell" id="brand-film">
      <div className="section-heading brand-video-heading">
        <div><span className="eyebrow">تصویر برند / ONYX SHOP</span><h2>نگاه ما به <em>فرم</em></h2></div>
        <span className="section-index">۰۲ / ۰۳</span>
      </div>
      <div className="brand-video-layout">
        <BrandVideoPlayer src={video.videoUrl} poster={video.posterUrl} title={video.title} />
        <div className="brand-video-copy">
          <span className="eyebrow">فیلم کوتاه استودیو</span>
          <h3>{video.title}</h3>
          <p>{video.description}</p>
          <span className="video-meta">۰۱ / روایت ONYX SHOP</span>
        </div>
      </div>
    </section>
  );
}