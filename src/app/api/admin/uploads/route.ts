import { NextResponse } from "next/server";
import { backendErrorResponse, guardAdmin, jsonError } from "@/lib/admin/routes";
import { isWooCommerce } from "@/lib/woocommerce/env";
import { uploadMedia } from "@/lib/woocommerce/admin/service";
import { readSessionToken } from "@/lib/woocommerce/session";
import { DIRECTUS_URL, directusRequest } from "@/lib/directus/server";

/**
 * آپلود تصویر محصول یا ویدیوی برند.
 * - WooCommerce: کتابخانهٔ رسانهٔ وردپرس (wp/v2/media) با توکن نشست مدیر (JWT).
 * - Directus: /files در پوشهٔ store-media (فقط مالک).
 *
 * تصاویر و ویدیوها هر دو به‌صورت فایل در مخزن رسانه ذخیره می‌شوند؛ فقط URL
 * در تنظیمات/دیتابیس ذخیره می‌شود.
 */

const MAX_IMAGE_SIZE = 8 * 1024 * 1024;
const MAX_VIDEO_SIZE = 64 * 1024 * 1024;
const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/svg+xml"];
const VIDEO_TYPES = ["video/mp4", "video/webm", "video/ogg"];
const IMAGE_EXTENSIONS = ["jpg", "jpeg", "png", "webp", "gif", "svg"];
const VIDEO_EXTENSIONS = ["mp4", "webm", "ogv", "ogg"];

function extensionOf(name: string): string {
  return name.split(".").pop()?.toLowerCase() ?? "";
}

export async function POST(request: Request) {
  const guard = await guardAdmin(request, { ownerOnly: !isWooCommerce() });
  if (guard.error) return guard.error;

  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return jsonError(400, "فایلی برای آپلود ارسال نشده است.");

  const contentType = file.type || "application/octet-stream";
  const extension = extensionOf(file.name);
  const looksVideo = contentType.startsWith("video/") || VIDEO_EXTENSIONS.includes(extension);
  const looksImage = contentType.startsWith("image/") || IMAGE_EXTENSIONS.includes(extension);

  if (looksVideo) {
    if (!VIDEO_TYPES.includes(contentType) && !VIDEO_EXTENSIONS.includes(extension)) {
      return jsonError(400, "قالب ویدیو پشتیبانی نمی‌شود (MP4، WebM یا Ogg).");
    }
    if (file.size > MAX_VIDEO_SIZE) {
      return jsonError(400, "حجم ویدیو باید کمتر از ۶۴ مگابایت باشد.");
    }
  } else if (looksImage) {
    if (!IMAGE_TYPES.includes(contentType) && !IMAGE_EXTENSIONS.includes(extension)) {
      return jsonError(400, "قالب تصویر پشتیبانی نمی‌شود (JPG، PNG، WebP، GIF یا SVG).");
    }
    if (file.size > MAX_IMAGE_SIZE) {
      return jsonError(400, "حجم تصویر باید کمتر از ۸ مگابایت باشد.");
    }
  } else {
    return jsonError(400, "فقط تصویر یا ویدیو قابل آپلود است.");
  }

  try {
    if (isWooCommerce()) {
      const token = await readSessionToken();
      if (!token) return jsonError(401, "برای این عملیات باید وارد حساب شوید.");
      const media = await uploadMedia(file, token);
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
      signal: AbortSignal.timeout(120000),
    });
    if (!response.ok) return forwardFilesError(response);
    const payload = (await response.json()) as { data?: { id: string } };
    if (!payload.data?.id) return jsonError(502, "پاسخ آپلود نامعتبر بود.");
    return NextResponse.json({ fileId: payload.data.id, url: `/api/assets/${payload.data.id}` });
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