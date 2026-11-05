import type { Metadata } from "next";
import FavoritesList from "@/components/favorites/FavoritesList";

export const metadata: Metadata = {
  title: "علاقه‌مندی‌ها | ناوا",
  description: "فریم‌های نشان‌شده شما در فروشگاه ناوا.",
};

export default function FavoritesPage() {
  return <FavoritesList />;
}
