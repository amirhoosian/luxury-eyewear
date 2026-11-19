import { NextResponse } from "next/server";
import { supportErrorResponse } from "@/lib/support/api";
import { readGuestKey } from "@/lib/support/guest";
import { getGuestConversation } from "@/lib/woocommerce/admin/support";


type RouteContext = { params: Promise<{ id: string }> };

/** Fetch one of the guest's own conversations, including its full history. */
export async function GET(_request: Request, context: RouteContext) {
  const { id } = await context.params;
  const guestKey = await readGuestKey();
  if (!guestKey) {
    return NextResponse.json({ message: "نشست گفتگو یافت نشد." }, { status: 401 });
  }
  try {
    return NextResponse.json(await getGuestConversation(guestKey, id));
  } catch (error) {
    return supportErrorResponse(error);
  }
}