import Link from "next/link";
import BrandCatalogTrigger from "@/components/home/BrandCatalogTrigger";
import { getCatalogFacets } from "@/services/catalog";
import { ArrowUpRight } from "@phosphor-icons/react/ssr";

/** Featured-brands wordmark strip (real WooCommerce brands). */
export default async function BrandStrip() {
  const facets = await getCatalogFacets().catch(() => ({ categories: [], brands: [] }));
  if (facets.brands.length === 0) return null;

  return (
    <section id="categories" className="brand-strip-section shell" aria-label="برندهای منتخب">
      <div className="section-heading">
        <div>
          <span className="eyebrow">خانه‌های طراحی</span>
          <h2>
            برندهای <em>منتخب</em>
          </h2>
        </div>
        <div className="brand-strip-actions">
          <BrandCatalogTrigger />
          <Link className="text-link" href="/explore">
            همه برندها <ArrowUpRight size={15} weight="regular" aria-hidden="true" />
          </Link>
        </div>
      </div>

      <div className="brand-wordmarks" role="list">
        {facets.brands.map((brand) => (
          <Link
            className="brand-wordmark"
            key={brand.slug}
            href={`/explore?brand=${brand.slug}`}
            role="listitem"
          >
            {brand.name}
          </Link>
        ))}
      </div>
    </section>
  );
}