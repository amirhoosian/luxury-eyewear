import type { Metadata } from "next";
import FavoritesList from "@/components/favorites/FavoritesList";

export const metadata: Metadata = {
  title: "علاقه‌مندی‌ها",
  description: "فریم‌های نشان‌شده شما.",
};

export default function FavoritesPage() {
  return <FavoritesList />;
}
