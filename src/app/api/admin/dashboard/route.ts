import { NextResponse } from "next/server";
import { backendErrorResponse, guardAdmin } from "@/lib/admin/routes";
import { directusRequest } from "@/lib/directus/server";
import { listAdminOrders } from "@/lib/admin/queries";
import type { DashboardData } from "@/types/admin";

/**
 * دادهٔ داشبورد فقط از دادهٔ واقعی بک‌اند ساخته می‌شود.
 * آمار فروش از مجموع سفارش‌های وضعیت‌های قطعی (paid به بعد) محاسبه می‌شود؛
 * پرفروش‌ها از جمع quantity در order_items. هیچ عددی جعل نمی‌شود.
 */
export async function GET(request: Request) {
  const guard = await guardAdmin(request);
  if (guard.error) return guard.error;
  const { token, role } = guard.ctx;
  try {
    const summary = await directusRequest<{ data: DashboardData["summary"] }>(
      "/eyewear-commerce/operations/summary",
      { token },
    ).catch(() => ({ data: null }));

    const orders = await directusRequest<{ data: { status: string; total: string; date_created: string }[] }>(
      "/items/orders?fields=status,total,date_created&limit=-1",
      { token },
    );
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const captured = ["paid", "processing", "shipped", "delivered", "refunded"];
    const totalRevenue = orders.data
      .filter((order) => captured.includes(order.status))
      .reduce((sum, order) => sum + Number(order.total || 0), 0);
    const todayOrders = orders.data.filter((order) => new Date(order.date_created) >= todayStart).length;

    const lowStock = await directusRequest<{ data: { id: number; name_fa: string; slug: string; stock_quantity: number }[] }>(
      "/items/products?filter[status][_neq]=archived&filter[stock_quantity][_lte]=5&fields=id,name_fa,slug,stock_quantity&sort=stock_quantity&limit=8",
      { token },
    );

    const items = await directusRequest<{ data: { product_id: number | null; quantity: number }[] }>(
      "/items/order_items?fields=product_id,quantity&limit=-1",
      { token },
    ).catch(() => ({ data: [] as { product_id: number | null; quantity: number }[] }));
    const salesByProduct = new Map<number, number>();
    for (const item of items.data) {
      if (item.product_id) salesByProduct.set(item.product_id, (salesByProduct.get(item.product_id) ?? 0) + item.quantity);
    }
    const topIds = [...salesByProduct.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
    const bestSelling: DashboardData["bestSelling"] = [];
    for (const [productId] of topIds) {
      const product = await directusRequest<{ data: { id: number; name_fa: string; slug: string } | null }>(
        `/items/products/${productId}?fields=id,name_fa,slug`,
        { token },
      ).catch(() => ({ data: null }));
      if (product.data) bestSelling.push(product.data);
    }

    const recentOrdersResult = await listAdminOrders(token, role, { perPage: 5 });

    const customers = await directusRequest<{ data: { id: number; first_name: string; last_name: string; date_created: string | null }[] }>(
      "/items/customer_profiles?fields=id,first_name,last_name,date_created&sort=-date_created&limit=5",
      { token },
    );

    const [productsCount, customersCount] = await Promise.all([
      directusRequest<{ meta?: { filter_count?: number } }>("/items/products?filter[status][_neq]=archived&fields=id&limit=1&meta=filter_count", { token }),
      directusRequest<{ meta?: { filter_count?: number } }>("/items/customer_profiles?fields=id&limit=1&meta=filter_count", { token }),
    ]);

    const data: DashboardData = {
      summary: summary.data,
      totalRevenue: totalRevenue.toFixed(2),
      todayOrders,
      lowStockProducts: lowStock.data,
      recentOrders: recentOrdersResult.orders,
      bestSelling,
      recentCustomers: customers.data,
      totals: {
        products: productsCount.meta?.filter_count ?? 0,
        orders: orders.data.length,
        customers: customersCount.meta?.filter_count ?? 0,
      },
    };
    return NextResponse.json(data);
  } catch (error) {
    return backendErrorResponse(error);
  }
}
