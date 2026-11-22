import { Suspense } from "react";
import EditorialBanner from "@/components/home/EditorialBanner";
import HomeCatalog from "@/components/home/HomeCatalog";
import BrandStrip from "@/components/home/BrandStrip";

import CatalogOverlayProvider from "@/components/home/CatalogOverlayProvider";
import HeroVideo from "@/components/hero/HeroVideo";
import TryOnTeaser from "@/components/TryOnTeaser";

export default function Home() {
  return (
    <CatalogOverlayProvider>
      <Suspense fallback={<div className="hero-campaign hero-campaign--loading" aria-hidden="true" />}>
        <HeroVideo />
      </Suspense>
      <div className="page-flow">
        <Suspense fallback={<div className="collection-section shell"><p className="form-message" role="status">در حال خواندن کلکسیون…</p></div>}>
          <HomeCatalog />
        </Suspense>
        <Suspense fallback={null}>
          <BrandStrip />
        </Suspense>
        <TryOnTeaser />
        <EditorialBanner />
      </div>
    </CatalogOverlayProvider>
  );
}