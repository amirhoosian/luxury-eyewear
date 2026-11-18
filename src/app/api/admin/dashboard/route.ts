import { NextResponse } from "next/server";
import { backendErrorResponse, guardAdmin } from "@/lib/admin/routes";
import { isWooCommerce } from "@/lib/woocommerce/env";
import {
  getSalesOverview,
  listAdminOrders,
  listAdminProducts,
  listCustomers,
  type AdminActor,
} from "@/lib/woocommerce/admin/service";
import { readSessionToken } from "@/lib/woocommerce/session";
import { listAllAnnouncements, listMessages } from "@/lib/woocommerce/admin/features";
import { directusRequest } from "@/lib/directus/server";
import { listAdminOrders as listDirectusOrders } from "@/lib/admin/queries";
import type { DashboardData } from "@/types/admin";

/**
 * داشبورد فقط از دادهٔ واقعی بک‌اند ساخته می‌شود (بدون آمار جعلی).
 */

function actor(ctx: { role: string; userId: string; email: string }): AdminActor {
  return { id: ctx.userId, email: ctx.email, role: ctx.role === "owner" ? "super_admin" : "manager" };
}

export async function GET(request: Request) {
  const guard = await guardAdmin(request);
  if (guard.error) return guard.error;

  try {
    if (isWooCommerce()) {
      const token = await readSessionToken();
      return NextResponse.json(await wooDashboard(actor(guard.ctx), token));
    }
    return NextResponse.json(await directusDashboard(guard.ctx.token, guard.ctx.role));
  } catch (error) {
    return backendErrorResponse(error);
  }
}

async function wooDashboard(actor: AdminActor, token: string | null): Promise<DashboardData> {
  const [overview, recentOrdersResult, productsResult, customers, messagesResult, announcements] = await Promise.all([
    getSalesOverview(actor),
    listAdminOrders(actor, { perPage: 5 }).catch(() => ({ orders: [], total: 0 })),
    listAdminProducts(actor, { perPage: 100, status: "publish" }).catch(() => ({
      products: [],
      total: 0,
      page: 1,
      perPage: 100,
      totalPages: 1,
    })),
    listCustomers(actor).catch(() => []),
    token ? listMessages(token, { status: "new", perPage: 1 }).catch(() => null) : Promise.resolve(null),
    token ? listAllAnnouncements(token).catch(() => []) : Promise.resolve([]),
  ]);

  const lowStockProducts = productsResult.products
    .filter((product) => product.manage_stock !== false && product.stock_quantity > 0 && product.stock_quantity <= 5)
    .sort((a, b) => a.stock_quantity - b.stock_quantity)
    .slice(0, 8)
    .map((product) => ({ id: product.id, name_fa: product.name_fa, stock_quantity: product.stock_quantity, slug: product.slug }));

  const outOfStockProducts = productsResult.products
    .filter((product) => product.manage_stock !== false && product.stock_quantity <= 0)
    .sort((a, b) => a.stock_quantity - b.stock_quantity)
    .slice(0, 8)
    .map((product) => ({ id: product.id, name_fa: product.name_fa, stock_quantity: product.stock_quantity, slug: product.slug }));

  const bestSelling = productsResult.products
    .slice()
    .sort((a, b) => (b.total_sales ?? 0) - (a.total_sales ?? 0))
    .slice(0, 5)
    .map((product) => ({ id: product.id, name_fa: product.name_fa, slug: product.slug }));

  const recentCustomers = customers
    .slice()
    .sort((a, b) => (b.date_created ?? "").localeCompare(a.date_created ?? ""))
    .slice(0, 5)
    .map((customer) => ({ id: customer.id, first_name: customer.first_name, last_name: customer.last_name, date_created: customer.date_created }));

  const thirtyDaysAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;
  const newCustomers = customers.filter(
    (customer) => customer.date_created && new Date(customer.date_created).getTime() >= thirtyDaysAgo,
  ).length;

  const now = Date.now();
  const announcementsActive = announcements.filter((item) => {
    if (!item.published) return false;
    if (item.starts_at && new Date(item.starts_at).getTime() > now) return false;
    if (item.ends_at && new Date(item.ends_at).getTime() < now) return false;
    return true;
  }).length;

  return {
    summary: {
      orders_by_status: overview.ordersByStatus,
      payments_awaiting_review: 0,
      active_inventory_reservations: 0,
    },
    totalRevenue: overview.totalRevenue,
    todayRevenue: overview.todayRevenue,
    monthRevenue: overview.monthRevenue,
    todayOrders: overview.todayOrders,
    pendingOrders: overview.pendingOrders,
    averageOrderValue: overview.averageOrderValue,
    lowStockProducts,
    outOfStockProducts,
    recentOrders: recentOrdersResult.orders,
    bestSelling,
    recentCustomers,
    totals: overview.totals,
    newCustomers,
    salesTrend: overview.salesTrend,
    statusCounts: overview.ordersByStatus,
    paymentsAwaitingReview: 0,
    messagesUnanswered: messagesResult?.unanswered ?? 0,
    announcementsActive,
  };
}

async function directusDashboard(
  token: string,
  role: "owner" | "manager",
): Promise<DashboardData> {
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

  const recentOrdersResult = await listDirectusOrders(token, role, { perPage: 5 });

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
  return data;
}