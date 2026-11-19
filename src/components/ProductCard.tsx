"use client";

import Link from "next/link";
import { useCart } from "@/context/CartContext";
import { useFavorites } from "@/context/FavoritesContext";
import type { Product } from "@/types";
import ProductImage from "@/components/ProductImage";
import { ArrowUpRight, Heart, Plus } from "@phosphor-icons/react";
import { formatPrice } from "@/utils/format";

export default function ProductCard({ product }: { product: Product }) {
  const { addItem } = useCart();
  const { isFavorite, toggleFavorite } = useFavorites();
  const favorite = isFavorite(product.id);
  const firstVariant = product.availableColors[0];

  return (
    <article className="product-card">
      <Link className="card-image" href={`/product/${product.slug}`}>
        {product.images[0] && <ProductImage src={product.images[0]} alt={product.name} productName={product.name} fill sizes="(max-width: 650px) 50vw, 25vw" />}
        {!product.images[0] && <span className="card-image-empty" aria-hidden="true">O</span>}
        <span className="card-arrow"><ArrowUpRight size={17} weight="regular" aria-hidden="true" /></span>
      </Link>
      <button
        className={`card-favorite ${favorite ? "is-active" : ""}`}
        type="button"
        onClick={() => toggleFavorite(product.id)}
        aria-label={favorite ? `حذف ${product.name} از علاقه‌مندی‌ها` : `افزودن ${product.name} به علاقه‌مندی‌ها`}
        aria-pressed={favorite}
      >
        <Heart size={16} weight={favorite ? "fill" : "regular"} aria-hidden="true" />
      </button>
      <div className="card-meta"><span>{product.categoryLabel ?? product.category}</span><span>{product.brand}</span></div>
      <div className="card-title-row">
        <Link href={`/product/${product.slug}`}><h3>{product.name}</h3></Link>
        <button
          className="quick-add"
          type="button"
          onClick={() => void addItem(product, firstVariant ?? null).catch(() => undefined)}
          disabled={!product.inStock}
          aria-label={product.inStock ? `افزودن ${product.name} به سبد` : `${product.name} موجود نیست`}
        >
          <Plus size={16} weight="regular" aria-hidden="true" />
        </button>
      </div>
      <p>{formatPrice(product.price)}</p>
    </article>
  );
}
