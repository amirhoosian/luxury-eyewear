import HomeView from "@/components/home/HomeView";
import { getCatalogFacets, listProducts } from "@/services/catalog";
import type { CatalogFacets, Product } from "@/types";

/** Dynamic homepage content: real WooCommerce catalog read at request time. */
export default async function HomeCatalog() {
  const [facetsResult, productsResult] = await Promise.all([
    getCatalogFacets().catch((error: Error) => error),
    listProducts({ sort: "newest", perPage: 8 }).catch((error: Error) => error),
  ]);

  const categories: CatalogFacets["categories"] =
    facetsResult instanceof Error ? [] : facetsResult.categories;
  const brands: CatalogFacets["brands"] = facetsResult instanceof Error ? [] : facetsResult.brands;
  const products: Product[] = productsResult instanceof Error ? [] : productsResult.products;

  return (
    <HomeView
      categories={categories}
      brands={brands}
      products={products}
      loadError={productsResult instanceof Error}
    />
  );
}