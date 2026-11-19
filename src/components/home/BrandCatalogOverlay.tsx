"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { ArrowUpRight, X } from "@phosphor-icons/react";
import ProductImage from "@/components/ProductImage";
import { formatPrice, toPersianDigits } from "@/utils/format";
import type { CatalogFacets, Product } from "@/types";

export type CatalogHomeData = {
  brands: CatalogFacets["brands"];
  categories: CatalogFacets["categories"];
  products: Product[];
  total: number;
};

type BrandCatalogOverlayProps = {
  closing: boolean;
  data: CatalogHomeData | null;
  loading: boolean;
  error: string | null;
  onClose: () => void;
  onRetry: () => void;
};

function groupProductsByBrand(data: CatalogHomeData | null) {
  const groups = new Map<string, Product[]>();
  for (const product of data?.products ?? []) {
    const key = product.brandSlug ?? product.brand;
    const list = groups.get(key) ?? [];
    if (list.length < 6) list.push(product);
    groups.set(key, list);
  }
  return groups;
}

export default function BrandCatalogOverlay({
  closing,
  data,
  loading,
  error,
  onClose,
  onRetry,
}: BrandCatalogOverlayProps) {
  const overlayRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== "Tab") return;
      const focusable = overlayRef.current?.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])',
      );
  const list = focusable ? Array.from(focusable) : [];
      if (list.length === 0) return;
      const first = list[0];
      const last = list[list.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus?.();
    };
  }, [onClose]);

  const groups = groupProductsByBrand(data);
  const brands = (data?.brands ?? []).map((brand) => ({
    ...brand,
    products: groups.get(brand.slug) ?? [],
  }));

  return (
    <div
      className={`catalog-overlay${closing ? " is-closing" : ""}`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="catalog-title"
      ref={overlayRef}
    >
      <header className="catalog-head shell">
        <div>
          <span className="eyebrow">ONYX SHOP / کاتالوگ</span>
          <h2 id="catalog-title">کاتالوگ <em>برندها</em></h2>
        </div>
        <button className="catalog-close" type="button" onClick={onClose} aria-label="بستن کاتالوگ" ref={closeRef}>
          <X size={22} weight="regular" aria-hidden="true" />
        </button>
      </header>

      <div className="catalog-body shell">
        {loading && !data && <p className="catalog-state" role="status">در حال بارگذاری کاتالوگ برندها…</p>}
        {error && (
          <div className="catalog-state is-error" role="alert">
            <p>{error}</p>
            <button className="button button-outline" type="button" onClick={onRetry}>تلاش دوباره</button>
          </div>
        )}

        {data && (
          <>
            <div className="catalog-intro">
              <p>برندها و فریم‌های منتشرشده در فروشگاه ONYX SHOP را مرور کنید.</p>
              <span>{toPersianDigits(data.brands.length)} برند / {toPersianDigits(data.products.length)} فریم</span>
            </div>

            {brands.map((brand) => (
              <section className="catalog-brand" key={brand.slug} aria-labelledby={`brand-${brand.slug}`}>
                <div className="catalog-brand-head">
                  <div>
                    <span className="eyebrow">ONYX / BRAND</span>
                    <h3 id={`brand-${brand.slug}`}>{brand.name}</h3>
                  </div>
                  <span className="catalog-brand-count">{toPersianDigits(brand.count)} فریم</span>
                </div>

                {brand.products.length > 0 ? (
                  <div className="catalog-brand-products">
                    {brand.products.map((product) => (
                      <Link className="catalog-product" key={product.id} href={`/product/${product.slug}`}>
                        <span className="catalog-product-image">
                          {product.images[0] ? (
                            <ProductImage
                              src={product.images[0]}
                              alt={product.name}
                              productName={product.name}
                              fill
                              sizes="(max-width: 700px) 45vw, 22vw"
                            />
                          ) : (
                            <span className="catalog-product-empty" aria-hidden="true">O</span>
                          )}
                        </span>
                        <span className="catalog-product-meta">
                          <span>{product.categoryLabel ?? product.category}</span>
                          <span>{product.brand}</span>
                        </span>
                        <strong>{product.name}</strong>
                        <span className="catalog-product-price">{formatPrice(product.price)}</span>
                      </Link>
                    ))}
                  </div>
                ) : (
                  <Link className="catalog-brand-more" href={`/products?brand=${brand.slug}`}>
                    مشاهده محصولات {brand.name}
                    <ArrowUpRight size={16} weight="regular" aria-hidden="true" />
                  </Link>
                )}
              </section>
            ))}
          </>
        )}
      </div>
    </div>
  );
}