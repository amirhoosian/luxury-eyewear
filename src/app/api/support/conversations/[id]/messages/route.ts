import { NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/api/security";
import { supportErrorResponse } from "@/lib/support/api";
import { readGuestKey } from "@/lib/support/guest";
import { postGuestMessage } from "@/lib/woocommerce/admin/support";


type RouteContext = { params: Promise<{ id: string }> };

/** Append a customer message to one of the guest's own conversations. */
export async function POST(request: Request, context: RouteContext) {
  if (!assertSameOrigin(request)) {
    return NextResponse.json({ message: "درخواست نامعتبر است." }, { status: 403 });
  }
  const { id } = await context.params;
  const guestKey = await readGuestKey();
  if (!guestKey) {
    return NextResponse.json({ message: "نشست گفتگو یافت نشد." }, { status: 401 });
  }

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const text = typeof body?.body === "string" ? body.body.trim() : "";
  if (!text || text.length > 2000) {
    return NextResponse.json({ message: "متن پیام باید بین ۱ تا ۲۰۰۰ کاراکتر باشد." }, { status: 400 });
  }

  try {
    return NextResponse.json(await postGuestMessage(guestKey, id, text), { status: 201 });
  } catch (error) {
    return supportErrorResponse(error);
  }
}