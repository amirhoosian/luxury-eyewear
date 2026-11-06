import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "eyewear.ro6ot.ir" },
      { protocol: "http", hostname: "localhost" },
      { protocol: "https", hostname: "luxury-eyewear.vercel.app" },
    ],
    // Product assets are the store's own trusted SVG files served from the
    // backend; the optimizer rejects SVG unless this is enabled.
    dangerouslyAllowSVG: true,
    contentDispositionType: "attachment",
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
