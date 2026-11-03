import { products } from "@/data/products";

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
    description: "روایتی کوتاه از نگاه ناوا به فرم، نور و جزئیات.",
    posterUrl: products[2].images[0],
    videoUrl: null,
    isVisible: true,
    sortOrder: 1,
  },
];
