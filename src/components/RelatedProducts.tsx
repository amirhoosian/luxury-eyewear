import ProductCard from "@/components/ProductCard";
import type { Product } from "@/types";

export default function RelatedProducts({ products }: { products: Product[] }) {
  if (products.length === 0) return null;

  return (
    <section className="related-products shell" aria-label="فریم‌های مشابه">
      <div className="section-heading">
        <div><span className="eyebrow">پیشنهاد ONYX SHOP</span><h2>فریم‌های <em>مشابه</em></h2></div>
      </div>
      <div className="product-grid">
        {products.map((product) => <ProductCard key={product.id} product={product} />)}
      </div>
    </section>
  );
}
