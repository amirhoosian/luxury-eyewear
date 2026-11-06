import { NextResponse } from "next/server";
import { backendErrorResponse, guardAdmin } from "@/lib/admin/routes";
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

/** فهرست مشتریان از customer_profiles؛ ایمیل فقط برای مالک (خواندن کاربران). */
export async function GET(request: Request) {
  const guard = await guardAdmin(request);
  if (guard.error) return guard.error;
  const url = new URL(request.url);
  const query = url.searchParams.get("q")?.trim();
  try {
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

    const customers = profiles.data.map((row) => ({
      ...row,
      email: emails.get(row.user_id) ?? null,
    }));
    return NextResponse.json({ customers });
  } catch (error) {
    return backendErrorResponse(error);
  }
}
