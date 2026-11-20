"use client";

import Link from "next/link";
import ProductCard from "@/components/ProductCard";
import ProductImage from "@/components/ProductImage";
import type { CatalogFacets, Product } from "@/types";
import { ArrowUpRight, Headset, ShieldCheck, Truck } from "@phosphor-icons/react";
import { toPersianDigits } from "@/utils/format";

const cardNumbers = ["۰۱", "۰۲", "۰۳"];

type HomeViewProps = {
  categories: CatalogFacets["categories"];
  brands?: CatalogFacets["brands"];
  products: Product[];
  loadError?: boolean;
};

const benefits = [
  {
    icon: <ShieldCheck size={22} weight="regular" aria-hidden="true" />,
    title: "اصالت فریم",
    text: "تضمین اصالت و کیفیت فریم‌های منتخب",
  },
  {
    icon: <Truck size={22} weight="regular" aria-hidden="true" />,
    title: "ارسال سریع",
    text: "ارسال مطمئن به سراسر کشور",
  },
  {
    icon: <Headset size={22} weight="regular" aria-hidden="true" />,
    title: "پشتیبانی زنده",
    text: "مشاوره تخصصی انتخاب فریم",
  },
];

export default function HomeView({ categories, brands = [], products, loadError = false }: HomeViewProps) {
  const categoryCards = categories.slice(0, 3).map((category, index) => ({
    ...category,
    number: cardNumbers[index] ?? "",
    image: products.find((product) => product.category === category.slug)?.images[0] ?? "",
  }));

  return (
    <main>
      <section className="category-section shell" id="categories">
        <div className="section-heading">
          <div>
            <span className="eyebrow">انتخاب بر اساس حال‌وهوا</span>
            <h2>
              برای هر نگاه، <em>یک فرم</em>
            </h2>
          </div>
          <span className="section-index">۰۱ / ۰۳</span>
        </div>
        <div className="category-grid">
          {categoryCards.map((category) => (
            <Link className="category-card" key={category.slug} href={`/products?category=${category.slug}`}>
              {category.image && (
                <ProductImage
                  src={category.image}
                  alt={category.name}
                  productName={category.name}
                  fill
                  sizes="(max-width: 700px) 100vw, 33vw"
                />
              )}
              <span className="category-overlay" />
              <span className="category-number">{category.number}</span>
              <span className="category-name">
                {category.name}
                <b>
                  <ArrowUpRight size={22} weight="regular" aria-hidden="true" />
                </b>
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="collection-section shell" id="collection">
        <div className="section-heading collection-heading">
          <div>
            <span className="eyebrow">تازه‌ترین‌های ONYX</span>
            <h2>
              فریم‌های <em>جدید</em>
            </h2>
          </div>
          <Link className="text-link" href="/explore">
            مشاهده همه <ArrowUpRight size={15} weight="regular" aria-hidden="true" />
          </Link>
        </div>
        {loadError ? (
          <div className="empty-state" role="alert">
            <strong>خواندن محصولات ممکن نشد.</strong>
            <p>سرویس فروشگاه در دسترس نیست؛ لطفاً بعداً دوباره تلاش کنید.</p>
            <Link className="button button-light" href="/">
              تلاش دوباره
            </Link>
          </div>
        ) : products.length > 0 ? (
          <div className="product-grid">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <strong>به‌زودی فریم‌های جدید اضافه می‌شوند.</strong>
            <p>برای دیدن کلکسیون کامل به فروشگاه سر بزنید.</p>
            <Link className="button button-light" href="/products">
              مشاهده فروشگاه
            </Link>
          </div>
        )}
      </section>

      {brands.length > 0 && (
        <section className="brand-strip-section shell" aria-label="برندهای منتخب">
          <div className="section-heading">
            <div>
              <span className="eyebrow">خانه‌های طراحی</span>
              <h2>
                برندهای <em>منتخب</em>
              </h2>
            </div>
            <Link className="text-link" href="/explore">
              همه برندها <ArrowUpRight size={15} weight="regular" aria-hidden="true" />
            </Link>
          </div>
          <div className="brand-strip">
            {brands.slice(0, 8).map((brand) => (
              <Link className="brand-pill" key={brand.slug} href={`/explore?brand=${brand.slug}`}>
                <span>{brand.name}</span>
                <small>{toPersianDigits(brand.count)}</small>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="benefits-strip-section shell" aria-label="مزایای خرید از ONYX">
        <div className="benefits-strip">
          {benefits.map((benefit) => (
            <div className="benefit" key={benefit.title}>
              <span className="benefit-icon" aria-hidden="true">
                {benefit.icon}
              </span>
              <div>
                <strong>{benefit.title}</strong>
                <span>{benefit.text}</span>
              </div>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}