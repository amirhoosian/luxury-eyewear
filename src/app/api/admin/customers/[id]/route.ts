import { NextResponse } from "next/server";
import { backendErrorResponse, guardAdmin, jsonError } from "@/lib/admin/routes";
import { isWooCommerce } from "@/lib/woocommerce/env";
import { getCustomer as getWooCustomer, type AdminActor } from "@/lib/woocommerce/admin/service";
import { directusRequest } from "@/lib/directus/server";

type RouteContext = { params: Promise<{ id: string }> };

function actor(ctx: { role: string; userId: string; email: string }): AdminActor {
  return { id: ctx.userId, email: ctx.email, role: ctx.role === "owner" ? "super_admin" : "manager" };
}

/** پروفایل مشتری: اطلاعات تماس، نشانی‌ها، تعداد سفارش و مجموع خرید واقعی. */
export async function GET(request: Request, context: RouteContext) {
  const guard = await guardAdmin(request);
  if (guard.error) return guard.error;
  const { id } = await context.params;

  try {
    if (isWooCommerce()) {
      const customer = await getWooCustomer(actor(guard.ctx), id);
      if (!customer) return jsonError(404, "مشتری پیدا نشد.");
      return NextResponse.json(customer);
    }

    const profileResponse = await directusRequest<{ data: Record<string, unknown> | null }>(
      `/items/customer_profiles/${encodeURIComponent(id)}?fields=id,user_id,first_name,last_name,phone,status,date_created`,
      { token: guard.ctx.token },
    );
    const profile = profileResponse.data;
    if (!profile) return jsonError(404, "مشتری پیدا نشد.");
    const userId = profile.user_id as string | null;

    const addresses = userId
      ? await directusRequest<{ data: Record<string, unknown>[] }>(
          `/items/customer_addresses?filter[user_id][_eq]=${userId}&fields=id,recipient_name,phone,city,address_line1,postal_code,is_default&sort=-is_default&limit=-1`,
          { token: guard.ctx.token },
        ).catch(() => ({ data: [] as Record<string, unknown>[] }))
      : { data: [] as Record<string, unknown>[] };

    const orders = userId
      ? await directusRequest<{ data: { total: string; status: string }[] }>(
          `/items/orders?filter[user_id][_eq]=${userId}&fields=total,status&limit=-1`,
          { token: guard.ctx.token },
        ).catch(() => ({ data: [] as { total: string; status: string }[] }))
      : { data: [] as { total: string; status: string }[] };

    const paidStatuses = ["paid", "processing", "shipped", "delivered", "refunded"];
    const totalSpent = orders.data
      .filter((order) => paidStatuses.includes(order.status))
      .reduce((sum, order) => sum + Number(order.total || 0), 0);

    const email =
      guard.ctx.role === "owner" && userId
        ? (
            await directusRequest<{ data: { email: string } | null }>(`/users/${userId}?fields=email`, {
              token: guard.ctx.token,
            }).catch(() => ({ data: null }))
          ).data?.email ?? null
        : null;

    return NextResponse.json({
      ...profile,
      email,
      addresses: addresses.data,
      ordersCount: orders.data.length,
      totalSpent: String(totalSpent),
    });
  } catch (error) {
    return backendErrorResponse(error);
  }
}