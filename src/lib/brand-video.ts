import "server-only";

import { brandVideos } from "@/data/content";
import { directusRequest } from "@/lib/directus/server";
import { isWooCommerce, wordpressInternalUrl } from "@/lib/woocommerce/env";
import type { BrandVideoConfig } from "@/types/admin";

export type { BrandVideoConfig } from "@/types/admin";

const fallbackVideo = brandVideos[0];

export const defaultBrandVideo: BrandVideoConfig = {
  enabled: fallbackVideo.isVisible,
  title: fallbackVideo.title,
  description: fallbackVideo.description,
  videoUrl: fallbackVideo.videoUrl ?? "",
  posterUrl: fallbackVideo.posterUrl,
  updatedAt: null,
  isDefault: true,
};

type RawBrandVideo = {
  enabled?: unknown;
  title?: unknown;
  description?: unknown;
  video_url?: unknown;
  poster_url?: unknown;
  videoUrl?: unknown;
  posterUrl?: unknown;
  updated_at?: unknown;
  updatedAt?: unknown;
  is_default?: unknown;
  isDefault?: unknown;
};

function stringOrFallback(value: unknown, fallback: string): string {
  return typeof value === "string" && value.trim() ? value.trim() : fallback;
}

function safeUrl(value: unknown, fallback: string): string {
  const candidate = typeof value === "string" ? value.trim() : "";
  if (!candidate) return fallback;
  try {
    const url = new URL(candidate);
    return url.protocol === "http:" || url.protocol === "https:" ? candidate : fallback;
  } catch {
    return fallback;
  }
}

export function normalizeBrandVideo(raw: unknown): BrandVideoConfig {
  if (!raw || typeof raw !== "object") return defaultBrandVideo;
  const data = raw as RawBrandVideo;
  const rawVideo =
    typeof data.video_url === "string"
      ? data.video_url.trim()
      : typeof data.videoUrl === "string"
        ? data.videoUrl.trim()
        : "";
  const rawPoster =
    typeof data.poster_url === "string"
      ? data.poster_url.trim()
      : typeof data.posterUrl === "string"
        ? data.posterUrl.trim()
        : "";
  const explicitDefault = data.is_default ?? data.isDefault;
  const isDefault =
    typeof explicitDefault === "boolean" ? explicitDefault : !rawVideo && !rawPoster;
  const updatedAt = data.updated_at ?? data.updatedAt;
  const hasSavedConfig = typeof updatedAt === "string" && updatedAt.trim() !== "";

  // The WooCommerce endpoint answers with `is_default: true`, empty URLs and a
  // null `updated_at` until an admin saves custom media. In that state the
  // bundled campaign image is the intended hero, not the legacy brand film.
  if (isDefault && !rawVideo && !rawPoster && !hasSavedConfig) return defaultBrandVideo;

  const enabled =
    typeof data.enabled === "boolean" ? data.enabled : defaultBrandVideo.enabled;
  // If an admin explicitly enables the hero but has not uploaded a custom
  // video, keep the bundled brand film available rather than silently
  // ignoring the toggle.
  const videoUrl = rawVideo
    ? safeUrl(rawVideo, "")
    : enabled
      ? defaultBrandVideo.videoUrl
      : "";
  const posterUrl = rawPoster
    ? safeUrl(rawPoster, defaultBrandVideo.posterUrl)
    : defaultBrandVideo.posterUrl;
  return {
    enabled,
    title: stringOrFallback(data.title, defaultBrandVideo.title),
    description: stringOrFallback(data.description, defaultBrandVideo.description),
    videoUrl,
    posterUrl,
    updatedAt: hasSavedConfig ? (updatedAt as string) : null,
    isDefault: false,
  };
}

export async function getBrandVideoConfig(): Promise<BrandVideoConfig> {
  if (isWooCommerce()) {
    try {
      const response = await fetch(`${wordpressInternalUrl()}/wp-json/onyx/v1/brand-video`, {
        cache: "no-store",
        signal: AbortSignal.timeout(10000),
      });
      if (response.ok) {
        return normalizeBrandVideo(await response.json());
      }
    } catch {
      // Fall back to the bundled film below.
    }
    return defaultBrandVideo;
  }

  try {
    const response = await directusRequest<{ data?: { value?: unknown }[] }>(
      `/items/store_settings?filter[key][_eq]=brand_video&fields=value&limit=1`,
      { revalidate: 0 },
    );
    const raw = response.data?.[0]?.value;
    if (typeof raw === "string") {
      try {
        return normalizeBrandVideo(JSON.parse(raw));
      } catch {
        return defaultBrandVideo;
      }
    }
    if (raw && typeof raw === "object") {
      return normalizeBrandVideo(raw);
    }
  } catch {
    // Public Directus read may be restricted; use the bundled film.
  }
  return defaultBrandVideo;
}

export type BrandVideoInput = {
  action: "save" | "reset";
  enabled?: boolean;
  title?: string;
  description?: string;
  video_url?: string;
  poster_url?: string;
};

export type BrandVideoValidation =
  | { ok: true; value: BrandVideoInput }
  | { ok: false; message: string };

function validOptionalUrl(value: unknown): value is string | undefined {
  if (value === undefined || value === null) return true;
  if (typeof value !== "string") return false;
  const trimmed = value.trim();
  if (!trimmed) return true;
  try {
    const url = new URL(trimmed);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

export function validateBrandVideoInput(raw: unknown): BrandVideoValidation {
  if (!raw || typeof raw !== "object") {
    return { ok: false, message: "دادهٔ نامعتبر است." };
  }
  const body = raw as Record<string, unknown>;
  const action = body.action === "reset" ? "reset" : body.action === "save" ? "save" : null;
  if (!action) return { ok: false, message: "عملیات نامعتبر است." };
  if (action === "reset") return { ok: true, value: { action } };

  if (body.enabled !== undefined && typeof body.enabled !== "boolean") {
    return { ok: false, message: "وضعیت فعال/غیرفعال نامعتبر است." };
  }
  if (body.title !== undefined && (typeof body.title !== "string" || body.title.length > 120)) {
    return { ok: false, message: "عنوان باید کمتر از ۱۲۰ کاراکتر باشد." };
  }
  if (body.description !== undefined && (typeof body.description !== "string" || body.description.length > 600)) {
    return { ok: false, message: "توضیح باید کمتر از ۶۰۰ کاراکتر باشد." };
  }
  if (body.video_url !== undefined && !validOptionalUrl(body.video_url)) {
    return { ok: false, message: "آدرس ویدیو نامعتبر است." };
  }
  if (body.poster_url !== undefined && !validOptionalUrl(body.poster_url)) {
    return { ok: false, message: "آدرس تصویر کاور نامعتبر است." };
  }

  return {
    ok: true,
    value: {
      action,
      enabled: typeof body.enabled === "boolean" ? body.enabled : undefined,
      title: typeof body.title === "string" ? body.title.trim() : undefined,
      description: typeof body.description === "string" ? body.description.trim() : undefined,
      video_url: typeof body.video_url === "string" ? body.video_url.trim() : undefined,
      poster_url: typeof body.poster_url === "string" ? body.poster_url.trim() : undefined,
    },
  };
}