/** Backend-ready contract for a homepage brand video record. */
export type BrandVideo = {
  id: string;
  title: string;
  description: string;
  posterUrl: string;
  videoUrl: string | null;
  isVisible: boolean;
  sortOrder: number;
};

export const brandVideos: BrandVideo[] = [
  {
    id: "studio-film-01",
    title: "زیبایی در جزئیات",
    description: "کلکسیون عینک‌های آفتابی ONYX؛ فرم‌هایی برای نگاه‌های متمایز.",
    // Image-first campaign default. The brand film remains available and can be
    // re-enabled from the admin brand-video settings.
    posterUrl: "/images/hero/onyx-campaign-hero.jpg",
    videoUrl: "/videos/brand-film.mp4",
    isVisible: false,
    sortOrder: 1,
  },
];
