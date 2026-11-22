import { NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/api/security";
import { AppError } from "@/lib/errors/messages";
import { errorResponse } from "@/lib/errors/response";
import { isWooCommerce } from "@/lib/woocommerce/env";
import { listShippingZones } from "@/lib/woocommerce/shipping";
import { quoteShippingMethods } from "@/lib/shipping/quote";
import { validateShippingArea } from "@/lib/shipping/validation";

const NO_METHODS_MESSAGE = "برای آدرس انتخاب‌شده روش ارسال فعالی وجود ندارد.";

function firstError(errors: Record<string, string | undefined>): string {
  return Object.values(errors).find(Boolean) ?? "اطلاعات آدرس معتبر نیست.";
}

async function quote(address: unknown, subtotal: unknown) {
  const validation = validateShippingArea(address);
  if (!validation.ok) {
    const message = firstError(validation.errors);
    return errorResponse(
      new AppError(message, { status: 400, code: "validation", fields: validation.errors }),
    );
  }

  if (!isWooCommerce()) {
    return NextResponse.json(
      { message: "سرویس محاسبهٔ ارسال در حالت فعلی بک‌اند پشتیبانی نمی‌شود.", methods: [], default_method_id: null },
      { status: 503 },
    );
  }

  try {
    const zones = await listShippingZones();
    const quoteResult = quoteShippingMethods(zones, validation.value, Number(subtotal));
    return NextResponse.json({
      ...quoteResult,
      backend: "woocommerce",
      ...(quoteResult.methods.length === 0 ? { message: NO_METHODS_MESSAGE } : {}),
    });
  } catch (error) {
    return errorResponse(error, "محاسبهٔ هزینهٔ ارسال ممکن نشد؛ لطفاً دوباره تلاش کنید.");
  }
}

export async function POST(request: Request) {
  if (!assertSameOrigin(request)) {
    return NextResponse.json({ message: "درخواست نامعتبر است." }, { status: 403 });
  }
  const body = (await request.json().catch(() => null)) as
    | { address?: unknown; subtotal?: unknown }
    | null;
  if (!body) return NextResponse.json({ message: "دادهٔ نامعتبر است." }, { status: 400 });
  return quote(body.address ?? {}, body.subtotal ?? 0);
}

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const address = {
    province: params.get("province") ?? undefined,
    city: params.get("city") ?? undefined,
    postal_code: params.get("postal_code") ?? params.get("postcode") ?? undefined,
    latitude: params.get("lat") ?? params.get("latitude") ?? undefined,
    longitude: params.get("lng") ?? params.get("longitude") ?? undefined,
  };
  return quote(address, params.get("subtotal") ?? 0);
}