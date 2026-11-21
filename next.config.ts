import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Produce a self-contained server bundle for the Docker runtime image.
  // The build traces only the files needed at runtime (see node_modules/next/dist/docs).
  output: "standalone",
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "eyewear.ro6ot.ir" },
      { protocol: "https", hostname: "luxury-eyewear.vercel.app" },
      // Production WooCommerce media (WordPress) is served from the storefront origin.
      { protocol: "https", hostname: "shop.onyxdev.ir" },
      // Local headless WordPress/WooCommerce (Docker Compose).
      { protocol: "http", hostname: "wordpress" },
      { protocol: "http", hostname: "localhost" },
      { protocol: "http", hostname: "127.0.0.1" },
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
    // Pin the workspace root to this repo so module resolution uses the
    // project's node_modules (a parent pnpm-lock.yaml otherwise misleads it).
    root: __dirname,
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
