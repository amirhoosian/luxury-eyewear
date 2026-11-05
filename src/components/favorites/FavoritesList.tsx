"use client";

import Link from "next/link";
import { useFavorites } from "@/context/FavoritesContext";
import { products } from "@/data/products";
import ProductCard from "@/components/ProductCard";
import { toPersianDigits } from "@/utils/format";

export default function FavoritesList() {
  const { favorites, clearFavorites } = useFavorites();
  const favoriteProducts = products.filter((product) => favorites.includes(product.id));

  return (
    <main className="favorites-page shell">
      <header className="page-heading">
        <span className="eyebrow">ذخیره‌شده‌های شما</span>
        <h1>علاقه‌مندی‌ها</h1>
        <p>فریم‌هایی که با نشان علاقه‌مندی ذخیره کرده‌اید.</p>
      </header>

      {favoriteProducts.length > 0 ? (
        <>
          <div className="results-meta">
            <span>{toPersianDigits(favoriteProducts.length)} فریم</span>
            <button className="text-link" type="button" onClick={clearFavorites}>پاک کردن همه</button>
          </div>
          <div className="product-grid">
            {favoriteProducts.map((product) => <ProductCard key={product.id} product={product} />)}
          </div>
        </>
      ) : (
        <div className="empty-state">
          <strong>هنوز علاقه‌مندی ندارید.</strong>
          <p>با انتخاب نشان قلب روی هر فریم، آن را برای بعد ذخیره کنید.</p>
          <Link className="button button-light" href="/products">مشاهده فروشگاه</Link>
        </div>
      )}
    </main>
  );
}
