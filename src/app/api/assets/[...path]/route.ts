import { DIRECTUS_URL } from "@/lib/directus/server";
import { NextResponse } from "next/server";

/**
 * Server-side proxy for Directus assets.
 * Directus assets require authentication; this route forwards requests with proper headers.
 * Images are cached at the CDN/edge level to reduce backend load.
 */

type RouteContext = { params: Promise<{ path?: string[] }> };

export async function GET(request: Request, context: RouteContext) {
  const { path } = await context.params;
  const suffix = (path ?? []).join("/");
  const incoming = new URL(request.url);

  // Build the target Directus asset URL
  const target = `${DIRECTUS_URL}/assets/${suffix}${incoming.search}`;

  try {
    const response = await fetch(target, {
      method: "GET",
      headers: {
        Accept: request.headers.get("Accept") || "image/*",
      },
      cache: "force-cache", // Cache images at the edge
      signal: AbortSignal.timeout(30000),
    });

    if (!response.ok) {
      return NextResponse.json(
        { message: "Asset not available" },
        { status: response.status },
      );
    }

    // Get the image content type
    const contentType = response.headers.get("content-type") || "image/jpeg";

    // Get the image data
    const imageBuffer = await response.arrayBuffer();

    // Return the image with proper caching headers
    return new NextResponse(imageBuffer, {
      status: response.status,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=31536000, immutable", // 1 year cache
        "Content-Length": String(imageBuffer.byteLength),
      },
    });
  } catch {
    return NextResponse.json(
      { message: "Failed to fetch asset" },
      { status: 502 },
    );
  }
}
