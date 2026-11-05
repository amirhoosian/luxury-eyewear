import HomeView from "@/components/home/HomeView";
import { getCatalogFacets, listProducts } from "@/services/catalog";
import type { CatalogFacets, Product } from "@/types";

/** بخش داینامیک صفحه اصلی: خواندن کلکسیون و دسته‌ها از Directus در زمان درخواست. */
export default async function HomeCatalog() {
  const [categoriesResult, productsResult] = await Promise.all([
    getCatalogFacets().catch((error: Error) => error),
    listProducts({ sort: "featured", perPage: 8 }).catch((error: Error) => error),
  ]);

  const categories: CatalogFacets["categories"] = categoriesResult instanceof Error ? [] : categoriesResult.categories;
  const products: Product[] = productsResult instanceof Error ? [] : productsResult.products;

  return <HomeView categories={categories} products={products} loadError={productsResult instanceof Error} />;
}
