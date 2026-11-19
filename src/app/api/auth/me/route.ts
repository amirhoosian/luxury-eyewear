import { NextResponse } from "next/server";
import { isWooCommerce } from "@/lib/woocommerce/env";
import { getSessionUser as getWooSessionUser } from "@/lib/woocommerce/session";
import { getSessionUser as getDirectusSessionUser } from "@/lib/directus/session";

export async function GET() {
  if (isWooCommerce()) {
    const user = await getWooSessionUser();
    if (!user) return NextResponse.json({ user: null }, { status: 401 });
    return NextResponse.json({ user });
  }
  const user = await getDirectusSessionUser();
  if (!user) return NextResponse.json({ user: null }, { status: 401 });
  return NextResponse.json({ user });
}