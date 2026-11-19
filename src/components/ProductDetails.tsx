import Link from "next/link";
import ProductGallery from "@/components/ProductGallery";
import PurchasePanel from "@/components/PurchasePanel";
import type { Product } from "@/types";
import { formatPrice } from "@/utils/format";

export default function ProductDetails({ product }: { product: Product }) {
  return (
    <main className="product-page shell">
      <div className="breadcrumbs"><Link href="/">خانه</Link><span>/</span><span>{product.categoryLabel ?? product.category}</span><span>/</span><strong>{product.name}</strong></div>
      <div className="product-layout">
        <ProductGallery images={product.images} name={product.name} />
        <div className="product-info">
          <span className="eyebrow">{product.categoryLabel ?? product.category} / {product.brand || "ONYX SHOP"}</span>
          <h1>{product.name}</h1>
          <p className="product-price">
            {formatPrice(product.price)}
            {product.onSale && <s className="product-price-base">{formatPrice(product.basePrice)}</s>}
          </p>
          <p className="product-description">{product.description}</p>
          <div className="detail-rule" />
          <PurchasePanel product={product} />
          <div className="specifications">
            <span className="eyebrow">مشخصات</span>
            <div className="spec-grid spec-grid-2">
              {product.specifications.map(([label, value]) => (
                <div key={label}><strong>{value}</strong><span>{label}</span></div>
              ))}
            </div>
            {!product.inStock && <p className="form-error" role="status">این فریم در حال حاضر موجود نیست.</p>}
          </div>
        </div>
      </div>
    </main>
  );
}
