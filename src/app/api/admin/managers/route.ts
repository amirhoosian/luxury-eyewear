import { NextResponse } from "next/server";
import { backendErrorResponse, guardAdmin, jsonError } from "@/lib/admin/routes";
import { directusRequest } from "@/lib/directus/server";

/**
 * مدیریت مدیران فروشگاه — فقط مالک.
 * هر کاربر تازه‌ساخت همیشه با نقش «Eyewear Store Manager» ساخته می‌شود؛
 * ارتقا به نقش مالک از طریق این رابط وجود ندارد (تضمین ضد ترفیع خودسرانه).
 */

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
    const roleId = await findManagerRoleId(guard.ctx.token);
    if (!roleId) return jsonError(502, "نقش مدیر فروشگاه در بک‌اند یافت نشد. ابتدا bootstrap-commerce اجرا شود.");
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
