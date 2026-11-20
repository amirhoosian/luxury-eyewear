"use client";

import Link from "next/link";
import ProductCard from "@/components/ProductCard";
import type { Product } from "@/types";
import { ArrowUpRight } from "@phosphor-icons/react";

type HomeViewProps = {
  products: Product[];
  loadError?: boolean;
};

/**
 * Latest-products block. The homepage order follows the approved reference:
 * Hero → Newest products → Virtual try-on → Featured brands → Campaign banner.
 */
export default function HomeView({ products, loadError = false }: HomeViewProps) {
  return (
    <main>
      <section className="collection-section shell" id="collection">
        <div className="section-heading collection-heading">
          <div>
            <span className="eyebrow">جدیدترین‌های ONYX</span>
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
    </main>
  );
}