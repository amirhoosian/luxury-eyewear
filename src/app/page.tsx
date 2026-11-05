"use client";

import { FormEvent, useState } from "react";
import { filterProductsByCategory, products } from "@/data/products";
import type { ProductCategory } from "@/types";
import Hero from "@/components/Hero";
import ProductCard from "@/components/ProductCard";
import ProductImage from "@/components/ProductImage";
import BrandVideoSection from "@/components/BrandVideoSection";
import { ArrowUpRight, Sparkle } from "@phosphor-icons/react";

const categories: { key: ProductCategory; title: string; number: string; image: string }[] = [
  { key: "sunglasses", title: "آفتابی", number: "۰۱", image: products[0].images[0] },
  { key: "optical", title: "طبی", number: "۰۲", image: products[1].images[0] },
  { key: "limited", title: "محدود", number: "۰۳", image: products[4].images[0] },
];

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
      <Hero />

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
