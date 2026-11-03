"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { categoryLabels, filterProductsByCategory, products } from "@/data/products";
import { useCart } from "@/context/CartContext";
import type { ProductCategory } from "@/types";
import HeroSlideshow from "@/components/HeroSlideshow";
import ProductImage from "@/components/ProductImage";
import BrandVideoSection from "@/components/BrandVideoSection";
import { ArrowUpRight, Plus, Sparkle } from "@phosphor-icons/react";

function formatPrice(price: number): string {
  return `${new Intl.NumberFormat("fa-IR").format(price)} تومان`;
}

const categories: { key: ProductCategory; title: string; number: string; image: string }[] = [
  { key: "sunglasses", title: "آفتابی", number: "۰۱", image: products[0].images[0] },
  { key: "optical", title: "طبی", number: "۰۲", image: products[1].images[0] },
  { key: "limited", title: "محدود", number: "۰۳", image: products[4].images[0] },
];

function ProductCard({ product }: { product: (typeof products)[number] }) {
  const { addItem } = useCart();
  return (
    <article className="product-card">
      <Link className="card-image" href={`/product/${product.slug}`}>
        <ProductImage src={product.images[0]} alt={product.name} productName={product.name} fill sizes="(max-width: 650px) 50vw, 25vw" />
        <span className="card-arrow"><ArrowUpRight size={17} weight="regular" aria-hidden="true" /></span>
      </Link>
      <div className="card-meta"><span>{categoryLabels[product.category]}</span><span>{product.id.slice(-2)}</span></div>
      <div className="card-title-row">
        <Link href={`/product/${product.slug}`}><h3>{product.name}</h3></Link>
        <button className="quick-add" type="button" onClick={() => addItem(product, product.availableColors[0])} aria-label={`افزودن ${product.name} به سبد`}><Plus size={16} weight="regular" aria-hidden="true" /></button>
      </div>
      <p>{formatPrice(product.price)}</p>
    </article>
  );
}

export default function Home() {
  const [activeCategory, setActiveCategory] = useState<ProductCategory | "all">("all");
  const [email, setEmail] = useState("");
  const [emailMessage, setEmailMessage] = useState("");
  const visibleProducts = filterProductsByCategory(activeCategory);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!email.trim() || !email.includes("@")) {
      setEmailMessage("لطفاً یک ایمیل معتبر وارد کنید.");
      return;
    }
    setEmailMessage("ایمیل شما ثبت نشد؛ این فرم در حال حاضر فقط نمایشی است.");
  };

  return (
    <main>
      <HeroSlideshow selectedCategory={activeCategory} />

      <section className="category-section shell" id="categories">
        <div className="section-heading"><div><span className="eyebrow">انتخاب بر اساس حال‌وهوا</span><h2>برای هر نگاه، <em>یک فرم</em></h2></div><span className="section-index">۰۱ / ۰۳</span></div>
        <div className="category-grid">
          {categories.map((category) => (
            <button className="category-card" key={category.key} type="button" onClick={() => { setActiveCategory(category.key); document.getElementById("collection")?.scrollIntoView({ behavior: "smooth" }); }}>
              <ProductImage src={category.image} alt={category.title} productName={category.title} fill sizes="(max-width: 700px) 100vw, 33vw" />
              <span className="category-overlay" /><span className="category-number">{category.number}</span><span className="category-name">{category.title}<b><ArrowUpRight size={22} weight="regular" aria-hidden="true" /></b></span>
            </button>
          ))}
        </div>
      </section>

      <section className="collection-section shell" id="collection">
        <div className="section-heading collection-heading"><div><span className="eyebrow">اشیای پوشیدنی</span><h2>کلکسیون <em>ناوا</em></h2></div><div className="filter-tabs"><button className={activeCategory === "all" ? "active" : ""} onClick={() => setActiveCategory("all")} type="button">همه</button>{categories.map((category) => <button className={activeCategory === category.key ? "active" : ""} onClick={() => setActiveCategory(category.key)} type="button" key={category.key}>{category.title}</button>)}</div></div>
        <div className="product-grid">{visibleProducts.map((product) => <ProductCard key={product.id} product={product} />)}</div>
      </section>

      <BrandVideoSection />

      <section className="try-on-section shell" id="try-on">
          <div className="try-on-content"><span className="eyebrow">در حال توسعه / ۱۴۰۳</span><h2>قبل از انتخاب، <em>خودتان را ببینید.</em></h2><p>تجربه تست مجازی ناوا به‌زودی آماده می‌شود. برای باخبر شدن از زمان عرضه، ایمیل خود را ثبت کنید.</p><form noValidate onSubmit={handleSubmit}><label className="sr-only" htmlFor="try-on-email">ایمیل</label><input id="try-on-email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="ایمیل شما" /><button type="submit" aria-label="ثبت ایمیل"><ArrowUpRight size={18} weight="regular" aria-hidden="true" /></button></form>{emailMessage && <p className="form-message" role="status">{emailMessage}</p>}</div><div className="try-on-mark">N<Sparkle size={38} weight="thin" aria-hidden="true" /></div>
      </section>
    </main>
  );
}
