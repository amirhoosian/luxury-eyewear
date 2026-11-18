"use client";

import Link from "next/link";
import ProductCard from "@/components/ProductCard";
import ProductImage from "@/components/ProductImage";
import type { CatalogFacets, Product } from "@/types";
import { ArrowUpRight } from "@phosphor-icons/react";

const cardNumbers = ["۰۱", "۰۲", "۰۳"];

type HomeViewProps = {
  categories: CatalogFacets["categories"];
  products: Product[];
  loadError?: boolean;
};

export default function HomeView({ categories, products, loadError = false }: HomeViewProps) {
  const categoryCards = categories.slice(0, 3).map((category, index) => ({
    ...category,
    number: cardNumbers[index] ?? "",
    image: products.find((product) => product.category === category.slug)?.images[0] ?? "",
  }));

  return (
    <main>
      <section className="category-section shell" id="categories">
        <div className="section-heading"><div><span className="eyebrow">انتخاب بر اساس حال‌وهوا</span><h2>برای هر نگاه، <em>یک فرم</em></h2></div><span className="section-index">۰۱ / ۰۳</span></div>
        <div className="category-grid">
          {categoryCards.map((category) => (
            <Link className="category-card" key={category.slug} href={`/products?category=${category.slug}`}>
              {category.image && <ProductImage src={category.image} alt={category.name} productName={category.name} fill sizes="(max-width: 700px) 100vw, 33vw" />}
              <span className="category-overlay" /><span className="category-number">{category.number}</span><span className="category-name">{category.name}<b><ArrowUpRight size={22} weight="regular" aria-hidden="true" /></b></span>
            </Link>
          ))}
        </div>
      </section>

      <section className="collection-section shell" id="collection">
        <div className="section-heading collection-heading">
          <div><span className="eyebrow">اشیای پوشیدنی</span><h2>کلکسیون <em>ONYX SHOP</em></h2></div>
          <div className="filter-tabs">
            <Link href="/products" className="active">همه</Link>
            {categories.map((category) => (
              <Link key={category.slug} href={`/products?category=${category.slug}`}>{category.name}</Link>
            ))}
          </div>
        </div>
        {loadError ? (
          <div className="empty-state" role="alert">
            <strong>خواندن محصولات ممکن نشد.</strong>
            <p>سرویس فروشگاه در دسترس نیست؛ لطفاً بعداً دوباره تلاش کنید.</p>
            <Link className="button button-light" href="/">تلاش دوباره</Link>
          </div>
        ) : (
          <div className="product-grid">{products.map((product) => <ProductCard key={product.id} product={product} />)}</div>
        )}
      </section>
    </main>
  );
}
