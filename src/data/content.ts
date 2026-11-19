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
    title: "فرم، پیش از هر چیز",
    description: "روایتی کوتاه از نگاه ONYX به فرم، نور و جزئیات.",
    posterUrl: "/videos/brand-film-poster.jpg",
    videoUrl: "/videos/brand-film.mp4",
    isVisible: true,
    sortOrder: 1,
  },
];
