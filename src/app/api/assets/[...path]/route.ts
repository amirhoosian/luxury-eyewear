import { DIRECTUS_URL } from "@/lib/directus/server";
import { getAccessToken } from "@/lib/directus/session";
import { NextResponse } from "next/server";

/**
 * Server-side proxy for Directus assets.
 * Directus assets require authentication; this route forwards requests with proper headers.
 * Images are cached at the CDN/edge level to reduce backend load.
 *
 * SECURITY: Uses authenticated requests with bearer tokens from user session.
 * Public assets are cached aggressively; private assets would need different caching strategy.
 */

type RouteContext = { params: Promise<{ path?: string[] }> };

export async function GET(request: Request, context: RouteContext) {
  const { path } = await context.params;
  const suffix = (path ?? []).join("/");

  // Validate path to prevent directory traversal
  if (
    suffix.includes("..") ||
    suffix.includes("\\") ||
    !/^[a-zA-Z0-9\-._/]+$/.test(suffix)
  ) {
    return NextResponse.json(
      { message: "Invalid asset path" },
      { status: 400 },
    );
  }

  const incoming = new URL(request.url);

  // Get authentication token from session
  const token = await getAccessToken();

  // For public storefront assets, we may need a public token or different approach
  // For now, try without auth first (for public assets), then with auth if that fails
  const target = `${DIRECTUS_URL}/assets/${suffix}${incoming.search}`;

  try {
    // First attempt: try without authentication (for public assets)
    let response = await fetch(target, {
      method: "GET",
      headers: {
        Accept: request.headers.get("Accept") || "image/*",
      },
      cache: "force-cache",
      signal: AbortSignal.timeout(30000),
    });

    // If 403, try with authentication
    if (response.status === 403 && token) {
      response = await fetch(target, {
        method: "GET",
        headers: {
          Accept: request.headers.get("Accept") || "image/*",
          Authorization: `Bearer ${token}`,
        },
        cache: "no-store", // Don't cache authenticated requests
        signal: AbortSignal.timeout(30000),
      });
    }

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

    // Validate content type to prevent XSS
    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
      "image/svg+xml",
      "image/gif",
      "video/mp4",
      "video/webm",
      "video/ogg",
    ];
    if (!allowedTypes.includes(contentType)) {
      return NextResponse.json(
        { message: "Invalid asset type" },
        { status: 403 },
      );
    }

    // Cache public assets for 1 year, authenticated assets for 1 hour
    const isPublic = !response.headers.get("authorization");
    const cacheControl = isPublic
      ? "public, max-age=31536000, immutable"
      : "private, max-age=3600";

    // Return the image with proper caching headers
    return new NextResponse(imageBuffer, {
      status: response.status,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": cacheControl,
        "Content-Length": String(imageBuffer.byteLength),
        // Security headers for SVG
        ...(contentType === "image/svg+xml" && {
          "Content-Disposition": "attachment",
          "X-Content-Type-Options": "nosniff",
        }),
      },
    });
  } catch {
    return NextResponse.json(
      { message: "Failed to fetch asset" },
      { status: 502 },
    );
  }
}
