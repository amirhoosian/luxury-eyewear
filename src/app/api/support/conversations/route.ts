import { NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/api/security";
import { supportErrorResponse } from "@/lib/support/api";
import { isSupportDepartment } from "@/lib/support/departments";
import { getOrCreateGuestKey, readGuestKey } from "@/lib/support/guest";
import {
  createGuestConversation,
  listGuestConversations,
} from "@/lib/woocommerce/admin/support";
import { isWooCommerce } from "@/lib/woocommerce/env";


/** List the guest's own support conversations. */
export async function GET() {
  const guestKey = await readGuestKey();
  if (!guestKey) return NextResponse.json({ conversations: [] });
  try {
    return NextResponse.json(await listGuestConversations(guestKey));
  } catch (error) {
    return supportErrorResponse(error);
  }
}

/** Start a new support conversation. */
export async function POST(request: Request) {
  if (!assertSameOrigin(request)) {
    return NextResponse.json({ message: "درخواست نامعتبر است." }, { status: 403 });
  }
  if (!isWooCommerce()) {
    return NextResponse.json({ message: "سیستم پشتیبانی فعال نیست." }, { status: 503 });
  }

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const department = typeof body?.department === "string" ? body.department.trim() : "";
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const phone = typeof body?.phone === "string" ? body.phone.trim() : "";
  const message = typeof body?.body === "string" ? body.body.trim() : "";

  if (!isSupportDepartment(department)) {
    return NextResponse.json({ message: "بخش پشتیبانی نامعتبر است." }, { status: 400 });
  }
  if (name.length < 2 || name.length > 80) {
    return NextResponse.json({ message: "نام باید بین ۲ تا ۸۰ کاراکتر باشد." }, { status: 400 });
  }
  if (phone.length > 20) {
    return NextResponse.json({ message: "شماره تماس نامعتبر است." }, { status: 400 });
  }
  if (!message || message.length > 2000) {
    return NextResponse.json({ message: "متن پیام باید بین ۱ تا ۲۰۰۰ کاراکتر باشد." }, { status: 400 });
  }

  const guestKey = await getOrCreateGuestKey();
  try {
    const conversation = await createGuestConversation(guestKey, {
      department,
      name,
      phone,
      body: message,
    });
    return NextResponse.json(conversation, { status: 201 });
  } catch (error) {
    return supportErrorResponse(error);
  }
}