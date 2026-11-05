import ProductCard from "@/components/ProductCard";
import { getRelatedProducts } from "@/services/catalog";
import type { Product } from "@/types";

export default function RelatedProducts({ product }: { product: Product }) {
  const related = getRelatedProducts(product);
  if (related.length === 0) return null;

  return (
    <section className="related-products shell" aria-label="فریم‌های مشابه">
      <div className="section-heading">
        <div><span className="eyebrow">پیشنهاد ناوا</span><h2>فریم‌های <em>مشابه</em></h2></div>
      </div>
      <div className="product-grid">
        {related.map((candidate) => <ProductCard key={candidate.id} product={candidate} />)}
      </div>
    </section>
  );
}
