import { NextResponse } from "next/server";
import { getCatalogFacets, listProducts } from "@/services/catalog";

/**
 * Public homepage catalog payload for the fullscreen brand catalog.
 * Returns published brands/categories and a generous product selection.
 */
export async function GET() {
  try {
    const [facets, products] = await Promise.all([
      getCatalogFacets(),
      listProducts({ sort: "featured", perPage: 48 }),
    ]);
    return NextResponse.json({
      brands: facets.brands,
      categories: facets.categories,
      products: products.products,
      total: products.total,
    });
  } catch {
    return NextResponse.json(
      { message: "خواندن کاتالوگ برندها ممکن نشد." },
      { status: 502 },
    );
  }
}