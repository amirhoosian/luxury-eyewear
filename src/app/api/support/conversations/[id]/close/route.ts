import { NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/api/security";
import { supportErrorResponse } from "@/lib/support/api";
import { readGuestKey } from "@/lib/support/guest";
import { closeGuestConversation } from "@/lib/woocommerce/admin/support";


type RouteContext = { params: Promise<{ id: string }> };

/** Close one of the guest's own conversations. */
export async function POST(request: Request, context: RouteContext) {
  if (!assertSameOrigin(request)) {
    return NextResponse.json({ message: "درخواست نامعتبر است." }, { status: 403 });
  }
  const { id } = await context.params;
  const guestKey = await readGuestKey();
  if (!guestKey) {
    return NextResponse.json({ message: "نشست گفتگو یافت نشد." }, { status: 401 });
  }
  try {
    return NextResponse.json(await closeGuestConversation(guestKey, id));
  } catch (error) {
    return supportErrorResponse(error);
  }
}