import { NextResponse } from "next/server";
import { backendErrorResponse, guardAdmin, jsonError } from "@/lib/admin/routes";
import { isWooCommerce } from "@/lib/woocommerce/env";
import { setManagerStatus, type AdminActor } from "@/lib/woocommerce/admin/users";
import { directusRequest } from "@/lib/directus/server";
import { MANAGER_POLICY_NAME } from "@/lib/admin/session";

type RouteContext = { params: Promise<{ id: string }> };

function actor(ctx: { role: string; userId: string; email: string }): AdminActor {
  return { id: ctx.userId, email: ctx.email, role: ctx.role === "owner" ? "super_admin" : "manager" };
}

/**
 * فعال/غیرفعال‌سازی مدیر. فقط مالک (SUPER_ADMIN).
 * مدیران هرگز نمی‌توانند مالک را تغییر دهند.
 */
export async function PATCH(request: Request, context: RouteContext) {
  const guard = await guardAdmin(request, { ownerOnly: true });
  if (guard.error) return guard.error;
  const { id } = await context.params;
  const body = (await request.json().catch(() => null)) as { status?: string } | null;
  if (!body || (body.status !== "active" && body.status !== "suspended")) {
    return jsonError(400, "وضعیت باید فعال یا غیرفعال باشد.");
  }

  try {
    if (isWooCommerce()) {
      await setManagerStatus(actor(guard.ctx), id, body.status);
      return NextResponse.json({ updated: true });
    }

    const user = await directusRequest<{ data: { role: { name: string } | null } | null }>(
      `/users/${encodeURIComponent(id)}?fields=role.name`,
      { token: guard.ctx.token },
    );
    if (user.data?.role?.name !== MANAGER_POLICY_NAME) {
      return jsonError(403, "فقط مدیران فروشگاه از این مسیر قابل مدیریت هستند.");
    }
    await directusRequest(`/users/${encodeURIComponent(id)}`, {
      token: guard.ctx.token,
      method: "PATCH",
      body: { status: body.status },
    });
    return NextResponse.json({ updated: true });
  } catch (error) {
    return backendErrorResponse(error);
  }
}