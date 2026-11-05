import { NextResponse } from "next/server";
import { DIRECTUS_URL, directusRequest } from "@/lib/directus/server";
import type { DirectusListResponse, DirectusProduct } from "@/lib/directus/types";
import { mapProduct } from "@/lib/directus/mappers";

/** داده عمومی محصولات برای تکمیل نمایش سبد خرید و علاقه‌مندی‌ها (فقط خواندن). */
export async function GET(request: Request) {
  const ids = new URL(request.url).searchParams.get("ids") ?? "";
  const validIds = ids.split(",").map((id) => Number(id.trim())).filter((id) => Number.isSafeInteger(id) && id > 0).slice(0, 50);
  if (validIds.length === 0) return NextResponse.json({ products: [] });
  const params = new URLSearchParams({
    "filter[id][_in]": validIds.join(","),
    "filter[status][_eq]": "published",
    fields: "id,slug,name_fa,price,sale_price,stock_quantity,availability,is_featured,category_id.slug,category_id.name_fa,brand_id.slug,brand_id.name_fa,images.sort,images.image,variants.id,variants.name_fa,variants.price,variants.sale_price,variants.stock_quantity,variants.attributes",
    limit: "50",
  });
  try {
    const response = await directusRequest<DirectusListResponse<DirectusProduct>>(`/items/products?${params.toString()}`);
    return NextResponse.json({ products: response.data.map((row) => mapProduct(row, DIRECTUS_URL)) });
  } catch {
    return NextResponse.json({ message: "خواندن محصولات ممکن نشد." }, { status: 502 });
  }
}
