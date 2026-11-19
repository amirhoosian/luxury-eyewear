import { Suspense } from "react";
import Hero from "@/components/Hero";
import HeroIntro from "@/components/home/HeroIntro";
import HomeCatalog from "@/components/home/HomeCatalog";
import BrandVideoSection from "@/components/BrandVideoSection";
import TryOnTeaser from "@/components/TryOnTeaser";

export default function Home() {
  return (
    <>
      <Hero />
      <HeroIntro />
      <Suspense fallback={<div className="collection-section shell"><p className="form-message" role="status">در حال خواندن کلکسیون…</p></div>}>
        <HomeCatalog />
      </Suspense>
      <Suspense fallback={<div className="brand-video-section shell"><p className="form-message" role="status">در حال بارگذاری ویدیوی برند…</p></div>}>
        <BrandVideoSection />
      </Suspense>
      <TryOnTeaser />
    </>
  );
}
