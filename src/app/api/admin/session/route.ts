import { NextResponse } from "next/server";
import { guardAdmin } from "@/lib/admin/routes";

/** نشست مدیر فعلی: نام، ایمیل و نقش (مالک/مدیر) — منبع حقیقت سمت سرور. */
export async function GET(request: Request) {
  const guard = await guardAdmin(request);
  if (guard.error) return guard.error;
  const { ctx } = guard;
  return NextResponse.json({ name: ctx.name, email: ctx.email, role: ctx.role });
}
