/**
 * Environment access for the WooCommerce backend.
 *
 * All values are server-only. Secrets (consumer key/secret, WP app password)
 * MUST never be prefixed with NEXT_PUBLIC_.
 *
 * Two base URLs are supported:
 * - WORDPRESS_URL          public URL (browser-facing, host fetches)
 * - WORDPRESS_URL_INTERNAL in-network URL used by the Next.js container
 *   (defaults to http://wordpress). Falls back to WORDPRESS_URL.
 */

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required environment variable: ${name}`);
  return value.replace(/\/$/, "");
}

function optional(name: string): string | undefined {
  const value = process.env[name];
  return value && value.trim() ? value.replace(/\/$/, "") : undefined;
}

/** Public WordPress origin (used in URLs handed to the browser). */
export function wordpressPublicUrl(): string {
  return optional("WORDPRESS_URL") ?? "http://localhost:8080";
}

/** In-network WordPress origin for server-to-server REST calls. */
export function wordpressInternalUrl(): string {
  return optional("WORDPRESS_URL_INTERNAL") ?? wordpressPublicUrl();
}

/** Which backend the storefront reads/writes. Defaults to directus. */
export type BackendName = "directus" | "woocommerce";

export function backendName(): BackendName {
  const value = (process.env.BACKEND ?? "directus").trim().toLowerCase();
  return value === "woocommerce" ? "woocommerce" : "directus";
}

export function isWooCommerce(): boolean {
  return backendName() === "woocommerce";
}

/** wc/v3 REST credentials (server-side only). */
export function wcCredentials(): { consumerKey: string; consumerSecret: string } {
  const consumerKey = process.env.WC_CONSUMER_KEY;
  const consumerSecret = process.env.WC_CONSUMER_SECRET;
  if (!consumerKey || !consumerSecret) {
    throw new Error(
      "WooCommerce REST credentials are not configured (WC_CONSUMER_KEY / WC_CONSUMER_SECRET).",
    );
  }
  return { consumerKey, consumerSecret };
}

/** Whether wc/v3 credentials are present (for graceful degradation). */
export function hasWcCredentials(): boolean {
  return Boolean(process.env.WC_CONSUMER_KEY && process.env.WC_CONSUMER_SECRET);
}

/** Store API URL base, e.g. https://example.com/wp-json/wc/store/v1 */
export function storeApiBase(): string {
  return `${wordpressInternalUrl()}/wp-json/wc/store/v1`;
}

/** wc/v3 URL base, e.g. https://example.com/wp-json/wc/v3 */
export function wcApiBase(): string {
  return `${wordpressInternalUrl()}/wp-json/wc/v3`;
}

/** Public site origin for this storefront (used for absolute URLs, SEO). */
export function siteUrl(): string {
  return optional("NEXT_PUBLIC_SITE_URL") ?? "http://localhost:3000";
}

export { required as requiredEnv };