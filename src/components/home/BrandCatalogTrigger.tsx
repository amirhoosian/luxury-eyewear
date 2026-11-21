"use client";

import { SquaresFour } from "@phosphor-icons/react";
import { useCatalogOverlay } from "@/components/home/CatalogOverlayProvider";

/** Opens the full-screen animated brand catalog from the homepage. */
export default function BrandCatalogTrigger() {
  const { openCatalog } = useCatalogOverlay();

  return (
    <button className="brand-catalog-trigger" type="button" onClick={openCatalog}>
      <SquaresFour size={15} weight="regular" aria-hidden="true" />
      کاتالوگ برندها
    </button>
  );
}