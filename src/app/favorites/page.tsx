import type { Metadata } from "next";
import FavoritesList from "@/components/favorites/FavoritesList";

export const metadata: Metadata = {
  title: "علاقه‌مندی‌ها | ONYX SHOP",
  description: "فریم‌های نشان‌شده شما در فروشگاه ONYX SHOP.",
};

export default function FavoritesPage() {
  return <FavoritesList />;
}
