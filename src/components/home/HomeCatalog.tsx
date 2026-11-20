import HomeView from "@/components/home/HomeView";
import { listProducts } from "@/services/catalog";
import type { Product } from "@/types";

/** Newest products block for the homepage (real WooCommerce catalog). */
export default async function HomeCatalog() {
  const productsResult = await listProducts({ sort: "newest", perPage: 4 }).catch(
    (error: Error) => error,
  );
  const products: Product[] = productsResult instanceof Error ? [] : productsResult.products;

  return <HomeView products={products} loadError={productsResult instanceof Error} />;
}