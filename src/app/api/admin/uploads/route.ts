import { NextResponse } from "next/server";
import { backendErrorResponse, guardAdmin, jsonError } from "@/lib/admin/routes";
import { isWooCommerce } from "@/lib/woocommerce/env";
import { uploadMedia } from "@/lib/woocommerce/admin/service";
import { DIRECTUS_URL, directusRequest } from "@/lib/directus/server";

/**
 * آپلود تصویر محصول.
 * - WooCommerce: کتابخانهٔ رسانهٔ وردپرس (wp/v2/media) با احراز consumer key/secret.
 * - Directus: /files در پوشهٔ store-media (فقط مالک).
 */

const MAX_FILE_SIZE = 8 * 1024 * 1024;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/svg+xml"];

export async function POST(request: Request) {
  const guard = await guardAdmin(request, { ownerOnly: !isWooCommerce() });
  if (guard.error) return guard.error;

  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return jsonError(400, "فایلی برای آپلود ارسال نشده است.");
  if (file.size > MAX_FILE_SIZE) return jsonError(400, "حجم فایل باید کمتر از ۸ مگابایت باشد.");
  const contentType = file.type || "application/octet-stream";
  if (!ALLOWED_TYPES.includes(contentType)) {
    return jsonError(400, "قالب تصویر پشتیبانی نمی‌شود (JPG، PNG، WebP، GIF یا SVG).");
  }

  try {
    if (isWooCommerce()) {
      const media = await uploadMedia(file);
      return NextResponse.json({ fileId: String(media.id), url: media.src });
    }

    const folder = await directusRequest<{ data: { id: string }[] }>("/folders?filter[name][_eq]=store-media&fields=id&limit=1", {
      token: guard.ctx.token,
    });
    const folderId = folder.data[0]?.id;
    const uploadForm = new FormData();
    uploadForm.set("file", file, file.name);
    if (folderId) uploadForm.set("folder", folderId);
    uploadForm.set("title", file.name.replace(/\.[^.]+$/, ""));

    const response = await fetch(`${DIRECTUS_URL}/files`, {
      method: "POST",
      headers: { Authorization: `Bearer ${guard.ctx.token}` },
      body: uploadForm,
      signal: AbortSignal.timeout(60000),
    });
    if (!response.ok) return forwardFilesError(response);
    const payload = (await response.json()) as { data?: { id: string } };
    if (!payload.data?.id) return jsonError(502, "پاسخ آپلود نامعتبر بود.");
    return NextResponse.json({ fileId: payload.data.id });
  } catch (error) {
    return backendErrorResponse(error);
  }
}

async function forwardFilesError(response: Response): Promise<NextResponse> {
  const payload: unknown = await response.json().catch(() => null);
  const message =
    payload && typeof payload === "object" && "errors" in payload
      ? (payload as { errors?: { message?: string }[] }).errors?.[0]?.message
      : undefined;
  return jsonError(response.status >= 400 ? response.status : 502, message ?? "آپلود فایل ناموفق بود.");
}