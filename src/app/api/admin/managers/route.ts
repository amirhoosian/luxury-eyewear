import { NextResponse } from "next/server";
import { backendErrorResponse, guardAdmin, jsonError } from "@/lib/admin/routes";
import { isWooCommerce } from "@/lib/woocommerce/env";
import { listManagers as listWooManagers, createManager as createWooManager, type AdminActor } from "@/lib/woocommerce/admin/users";
import { directusRequest } from "@/lib/directus/server";

/**
 * مدیریت مدیران فروشگاه — فقط مالک (SUPER_ADMIN).
 * - WooCommerce: کاربران وردپرس با نقش onyx_manager.
 * - Directus: کاربران با نقش Eyewear Store Manager.
 * هیچ رابطی برای ارتقای خودسرانه به مالک وجود ندارد.
 */

function actor(ctx: { role: string; userId: string; email: string }): AdminActor {
  return { id: ctx.userId, email: ctx.email, role: ctx.role === "owner" ? "super_admin" : "manager" };
}

const MANAGER_ROLE_NAME = "Eyewear Store Manager";

async function findManagerRoleId(token: string): Promise<string | null> {
  const response = await directusRequest<{ data: { id: string; name: string }[] }>(
    `/roles?filter[name][_eq]=${encodeURIComponent(MANAGER_ROLE_NAME)}&fields=id&limit=1`,
    { token },
  );
  return response.data[0]?.id ?? null;
}

export async function GET(request: Request) {
  const guard = await guardAdmin(request, { ownerOnly: true });
  if (guard.error) return guard.error;
  try {
    if (isWooCommerce()) {
      return NextResponse.json({ managers: await listWooManagers(actor(guard.ctx)) });
    }
    const roleId = await findManagerRoleId(guard.ctx.token);
    if (!roleId) return jsonError(502, "نقش مدیر فروشگاه در بک‌اند یافت نشد.");
    const users = await directusRequest<{ data: Record<string, unknown>[] }>(
      `/users?filter[role][_eq]=${roleId}&fields=id,email,first_name,last_name,status,date_created&sort=-date_created&limit=-1`,
      { token: guard.ctx.token },
    );
    return NextResponse.json({ managers: users.data });
  } catch (error) {
    return backendErrorResponse(error);
  }
}

export async function POST(request: Request) {
  const guard = await guardAdmin(request, { ownerOnly: true });
  if (guard.error) return guard.error;
  const body = (await request.json().catch(() => null)) as {
    email?: string;
    password?: string;
    first_name?: string;
    last_name?: string;
  } | null;
  if (!body) return jsonError(400, "دادهٔ نامعتبر است.");
  const email = typeof body.email === "string" ? body.email.trim() : "";
  const password = typeof body.password === "string" ? body.password : "";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return jsonError(400, "ایمیل معتبر نیست.");
  if (password.length < 12 || !/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
    return jsonError(400, "رمز عبور باید دست‌کم ۱۲ نویسه و شامل حرف و عدد باشد.");
  }

  try {
    if (isWooCommerce()) {
      return NextResponse.json(await createWooManager(actor(guard.ctx), {
        email,
        password,
        first_name: body.first_name?.trim() || "",
        last_name: body.last_name?.trim() || "",
      }));
    }

    const roleId = await findManagerRoleId(guard.ctx.token);
    if (!roleId) return jsonError(502, "نقش مدیر فروشگاه در بک‌اند یافت نشد.");
    const response = await directusRequest<{ data: { id: string } }>("/users", {
      token: guard.ctx.token,
      method: "POST",
      body: {
        email,
        password,
        first_name: body.first_name?.trim() || null,
        last_name: body.last_name?.trim() || null,
        role: roleId,
        status: "active",
      },
    });
    return NextResponse.json({ id: response.data.id });
  } catch (error) {
    return backendErrorResponse(error);
  }
}