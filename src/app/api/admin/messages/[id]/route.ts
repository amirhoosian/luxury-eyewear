import { NextResponse } from "next/server";
import { guardAdmin, jsonError } from "@/lib/admin/routes";
import { readSessionToken } from "@/lib/woocommerce/session";
import { getMessage, replyMessage, updateMessage } from "@/lib/woocommerce/admin/features";

type RouteContext = { params: Promise<{ id: string }> };

function errorResponse(error: unknown): NextResponse {
  const status = typeof (error as { status?: number }).status === "number" ? (error as { status: number }).status : 502;
  return NextResponse.json(
    { message: error instanceof Error ? error.message : "درخواست ناموفق بود." },
    { status: status >= 400 && status < 600 ? status : 502 },
  );
}

async function requireAdmin(request: Request) {
  const guard = await guardAdmin(request, { ownerOnly: true });
  if (guard.error) return { error: guard.error } as const;
  const token = await readSessionToken();
  if (!token) return { error: jsonError(401, "نشست مدیریتی یافت نشد.") } as const;
  return { token } as const;
}

export async function GET(request: Request, context: RouteContext) {
  const auth = await requireAdmin(request);
  if ("error" in auth) return auth.error;
  const { id } = await context.params;
  try {
    return NextResponse.json(await getMessage(auth.token, id));
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  const auth = await requireAdmin(request);
  if ("error" in auth) return auth.error;
  const { id } = await context.params;
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return jsonError(400, "دادهٔ نامعتبر است.");
  try {
    return NextResponse.json(
      await updateMessage(auth.token, id, {
        status: typeof body.status === "string" ? body.status : undefined,
        assignee: body.assignee === undefined ? undefined : (body.assignee as number | string | null),
        read: typeof body.read === "boolean" ? body.read : undefined,
      }),
    );
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request, context: RouteContext) {
  const auth = await requireAdmin(request);
  if ("error" in auth) return auth.error;
  const { id } = await context.params;
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const reply = typeof body?.body === "string" ? body.body.trim() : "";
  if (!reply) return jsonError(400, "متن پاسخ خالی است.");
  try {
    return NextResponse.json(await replyMessage(auth.token, id, reply), { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}