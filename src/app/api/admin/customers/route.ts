import { NextResponse } from "next/server";
import { backendErrorResponse, guardAdmin } from "@/lib/admin/routes";
import { isWooCommerce } from "@/lib/woocommerce/env";
import { listCustomers as listWooCustomers, type AdminActor } from "@/lib/woocommerce/admin/service";
import { directusRequest } from "@/lib/directus/server";

type ProfileRow = {
  id: number;
  user_id: string;
  first_name: string;
  last_name: string;
  phone: string | null;
  status: string;
  date_created: string | null;
};

function actor(ctx: { role: string; userId: string; email: string }): AdminActor {
  return { id: ctx.userId, email: ctx.email, role: ctx.role === "owner" ? "super_admin" : "manager" };
}

/** فهرست مشتریان. WooCommerce: /customers wc/v3. Directus: customer_profiles. */
export async function GET(request: Request) {
  const guard = await guardAdmin(request);
  if (guard.error) return guard.error;
  const query = new URL(request.url).searchParams.get("q")?.trim();

  try {
    if (isWooCommerce()) {
      const customers = await listWooCustomers(actor(guard.ctx), query);
      return NextResponse.json({ customers });
    }

    const search = new URLSearchParams({
      fields: "id,user_id,first_name,last_name,phone,status,date_created",
      sort: "-date_created",
      limit: "200",
    });
    if (query) search.set("search", query);
    const profiles = await directusRequest<{ data: ProfileRow[] }>(`/items/customer_profiles?${search.toString()}`, {
      token: guard.ctx.token,
    });

    const emails = new Map<string, string>();
    if (guard.ctx.role === "owner") {
      const users = await directusRequest<{ data: { id: string; email: string }[] | null }>(
        "/users?fields=id,email&limit=-1",
        { token: guard.ctx.token },
      ).catch(() => null);
      if (users?.data) for (const user of users.data) emails.set(user.id, user.email);
    }

    const customers = profiles.data.map((row) => ({ ...row, email: emails.get(row.user_id) ?? null }));
    return NextResponse.json({ customers });
  } catch (error) {
    return backendErrorResponse(error);
  }
}