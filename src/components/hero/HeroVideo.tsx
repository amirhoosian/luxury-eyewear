import { getBrandVideoConfig } from "@/lib/brand-video";
import HeroVideoPlayer from "@/components/hero/HeroVideoPlayer";

export default async function HeroVideo() {
  const video = await getBrandVideoConfig();
  return <HeroVideoPlayer video={video} />;
}