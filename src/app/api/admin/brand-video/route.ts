import { NextResponse } from "next/server";
import { backendErrorResponse, guardAdmin, jsonError } from "@/lib/admin/routes";
import {
  defaultBrandVideo,
  normalizeBrandVideo,
  validateBrandVideoInput,
  type BrandVideoConfig,
} from "@/lib/brand-video";
import { directusRequest } from "@/lib/directus/server";
import { readSessionToken } from "@/lib/woocommerce/session";
import { isWooCommerce } from "@/lib/woocommerce/env";
import {
  getBrandVideoSettings,
  saveBrandVideoSettings,
} from "@/lib/woocommerce/admin/features";

type SettingRow = { id?: number; key: string; value: unknown };

function toClientConfig(raw: unknown): BrandVideoConfig {
  return normalizeBrandVideo(raw);
}

async function readDirectusConfig(token: string): Promise<BrandVideoConfig> {
  try {
    const response = await directusRequest<{ data: SettingRow[] }>(
      `/items/store_settings?filter[key][_eq]=brand_video&fields=id,key,value&limit=1`,
      { token },
    );
    const raw = response.data[0]?.value;
    if (typeof raw === "string") {
      try {
        return toClientConfig(JSON.parse(raw));
      } catch {
        return defaultBrandVideo;
      }
    }
    if (raw && typeof raw === "object") return toClientConfig(raw);
  } catch {
    // No stored setting yet.
  }
  return defaultBrandVideo;
}

async function writeDirectusConfig(token: string, config: BrandVideoConfig): Promise<void> {
  const value = JSON.stringify({
    enabled: config.enabled,
    title: config.title,
    description: config.description,
    video_url: config.videoUrl,
    poster_url: config.posterUrl,
    updated_at: config.updatedAt,
  });
  const existing = await directusRequest<{ data: SettingRow[] }>(
    `/items/store_settings?filter[key][_eq]=brand_video&fields=id&limit=1`,
    { token },
  );
  if (existing.data[0]?.id) {
    await directusRequest(`/items/store_settings/${existing.data[0].id}`, {
      token,
      method: "PATCH",
      body: { value },
    });
    return;
  }
  await directusRequest("/items/store_settings", {
    token,
    method: "POST",
    body: { key: "brand_video", value },
  });
}

async function deleteDirectusConfig(token: string): Promise<void> {
  const existing = await directusRequest<{ data: SettingRow[] }>(
    `/items/store_settings?filter[key][_eq]=brand_video&fields=id&limit=1`,
    { token },
  );
  if (existing.data[0]?.id) {
    await directusRequest(`/items/store_settings/${existing.data[0].id}`, {
      token,
      method: "DELETE",
    });
  }
}

export async function GET(request: Request) {
  const guard = await guardAdmin(request, { ownerOnly: true });
  if (guard.error) return guard.error;
  try {
    if (isWooCommerce()) {
      const token = await readSessionToken();
      if (!token) return jsonError(401, "نشست مدیریتی یافت نشد.");
      return NextResponse.json({ config: toClientConfig(await getBrandVideoSettings(token)) });
    }
    return NextResponse.json({ config: await readDirectusConfig(guard.ctx.token) });
  } catch (error) {
    return backendErrorResponse(error);
  }
}

export async function POST(request: Request) {
  const guard = await guardAdmin(request, { ownerOnly: true });
  if (guard.error) return guard.error;

  const body = await request.json().catch(() => null);
  const validation = validateBrandVideoInput(body);
  if (!validation.ok) return jsonError(400, validation.message);

  try {
    if (isWooCommerce()) {
      const token = await readSessionToken();
      if (!token) return jsonError(401, "نشست مدیریتی یافت نشد.");
      const saved = await saveBrandVideoSettings(token, validation.value as Record<string, unknown>);
      return NextResponse.json({ config: toClientConfig(saved) });
    }

    if (validation.value.action === "reset") {
      await deleteDirectusConfig(guard.ctx.token);
      return NextResponse.json({ config: defaultBrandVideo });
    }

    const current = await readDirectusConfig(guard.ctx.token);
    const value = validation.value;
    const merged: BrandVideoConfig = {
      enabled: value.enabled ?? current.enabled,
      title: value.title ?? current.title,
      description: value.description ?? current.description,
      videoUrl: value.video_url ?? current.videoUrl,
      posterUrl: value.poster_url ?? current.posterUrl,
      updatedAt: new Date().toISOString(),
      isDefault: !(value.video_url ?? current.videoUrl) && !(value.poster_url ?? current.posterUrl),
    };
    await writeDirectusConfig(guard.ctx.token, merged);
    return NextResponse.json({ config: merged });
  } catch (error) {
    return backendErrorResponse(error);
  }
}