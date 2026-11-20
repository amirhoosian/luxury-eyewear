"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useCart } from "@/context/CartContext";
import { useFavorites } from "@/context/FavoritesContext";
import type { Product } from "@/types";
import ProductImage from "@/components/ProductImage";
import { ArrowUpRight, Check, Heart, Plus } from "@phosphor-icons/react";
import { formatPrice } from "@/utils/format";

export default function ProductCard({ product }: { product: Product }) {
  const { addItem } = useCart();
  const { isFavorite, toggleFavorite } = useFavorites();
  const favorite = isFavorite(product.id);
  const firstVariant = product.availableColors[0];
  const [added, setAdded] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    },
    [],
  );

  const quickAdd = async () => {
    if (!product.inStock) return;
    try {
      await addItem(product, firstVariant ?? null);
      setAdded(true);
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => setAdded(false), 1400);
    } catch {
      /* the global cart toast surfaces the error */
    }
  };

  const meta = product.brand || product.categoryLabel || product.category;
  const secondary = product.brand ? product.sku : product.categoryLabel ?? product.category;

  return (
    <article className="product-card">
      <div className="card-image-wrap">
        <Link className="card-image" href={`/product/${product.slug}`}>
          {product.images[0] ? (
            <ProductImage
              src={product.images[0]}
              alt={product.name}
              productName={product.name}
              fill
              sizes="(max-width: 650px) 50vw, 25vw"
            />
          ) : (
            <span className="card-image-empty" aria-hidden="true">
              O
            </span>
          )}
          <span className="card-arrow">
            <ArrowUpRight size={17} weight="regular" aria-hidden="true" />
          </span>
        </Link>

        {(product.onSale || product.isNew) && (
          <div className="card-badges">
            {product.onSale && <span className="card-badge card-badge-sale">تخفیف</span>}
            {product.isNew && <span className="card-badge card-badge-new">جدید</span>}
          </div>
        )}

        <button
          className={`card-favorite ${favorite ? "is-active" : ""}`}
          type="button"
          onClick={() => toggleFavorite(product.id)}
          aria-label={favorite ? `حذف ${product.name} از علاقه‌مندی‌ها` : `افزودن ${product.name} به علاقه‌مندی‌ها`}
          aria-pressed={favorite}
        >
          <Heart size={16} weight={favorite ? "fill" : "regular"} aria-hidden="true" />
        </button>
      </div>

      <div className="card-meta">
        <span>{meta}</span>
        {secondary && secondary !== meta && <span dir="ltr">{secondary}</span>}
      </div>

      <div className="card-title-row">
        <Link href={`/product/${product.slug}`}>
          <h3>{product.name}</h3>
        </Link>
        <button
          className={`quick-add ${added ? "is-added" : ""}`}
          type="button"
          onClick={() => void quickAdd()}
          disabled={!product.inStock}
          aria-label={product.inStock ? `افزودن ${product.name} به سبد` : `${product.name} موجود نیست`}
        >
          {added ? (
            <Check size={16} weight="bold" aria-hidden="true" />
          ) : (
            <Plus size={16} weight="regular" aria-hidden="true" />
          )}
        </button>
      </div>

      <p className="card-price">
        <span>{formatPrice(product.price)}</span>
        {product.onSale && <s>{formatPrice(product.basePrice)}</s>}
      </p>
    </article>
  );
}