import { NextResponse } from "next/server";
import { backendErrorResponse, guardAdmin } from "@/lib/admin/routes";
import { directusRequest } from "@/lib/directus/server";

/** فهرست دیدگاه‌ها با وضعیت پالایش‌شدنی — برای سامانهٔ پالایش دیدگاه. */
export async function GET(request: Request) {
  const guard = await guardAdmin(request);
  if (guard.error) return guard.error;
  const url = new URL(request.url);
  const status = url.searchParams.get("status");
  try {
    const search = new URLSearchParams({
      fields: "id,product_id.slug,product_id.name_fa,customer_name,rating,title_fa,body_fa,status,date_created",
      sort: "-date_created",
      limit: "100",
    });
    if (status && ["pending", "published", "rejected"].includes(status)) {
      search.set("filter[status][_eq]", status);
    }
    const response = await directusRequest<{ data: Record<string, unknown>[] }>(`/items/product_reviews?${search.toString()}`, {
      token: guard.ctx.token,
    });
    return NextResponse.json({ reviews: response.data });
  } catch (error) {
    return backendErrorResponse(error);
  }
}
