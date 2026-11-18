# ONYX SHOP — Architecture Decision Record

Status: Proposed — awaiting approval. No code changed.
Date: 2026-11-17

## 1. Context

Existing Next.js storefront (Persian RTL) on Directus. Goal: headless WordPress +
WooCommerce, local Docker Compose, later VPS deploy, preserve UX. See
`00-discovery-summary.md` and `01-audit.md`.

## 2. Target architecture

```
Browser
  │
  ▼
Next.js (3000)  ── server-only ──►  WordPress/WooCommerce (8080)
  │  public storefront                  ├─ Store API  /wp-json/wc/store/v1/*  (cart, checkout, products, session)
  │  httpOnly session cookies           └─ wc/v3 REST  (server-side admin/ops, API keys)
  │
  └─ image optimizer ──► wp-content/uploads (public)
                                      │
                                 MariaDB (internal only, volume)
```

- **Next.js** = public storefront only. Never a PHP theme.
- **WordPress** = CMS + admin (wp-admin). **WooCommerce** = commerce engine.
- **MariaDB** = single DB, no host port, persistent volume.
- Browser never sees WooCommerce consumer secrets or WP credentials.

## 3. Key decisions

| Area | Decision | Rationale |
|------|----------|-----------|
| Storefront API | WooCommerce **Store API** + `wc/v3` server-side | Store API is designed for headless cart/checkout/session; `wc/v3` for admin/ops. |
| Auth | WP-backed; Next.js httpOnly cookie session (`onyx_at`/`onyx_rt`), exchanged server-side | Keeps current security model; no secrets in browser. |
| Admin | **wp-admin**, retire custom `/admin` | Removes ~30 Directus-coupled routes; standard WooCommerce workflow. |
| Data | Scripted migration Directus → WooCommerce | Preserves slugs/images/SEO; Directus stays read-only. |
| Variants | WooCommerce **variable products** + global `Color` | Preserves swatch/per-color price/stock. |
| Brands | Native WooCommerce **brands** taxonomy | No third-party plugin. |
| Payments | Manual bank transfer (pending → admin confirms) | Matches today; no gateway credentials needed. |
| Media | Direct from `wp-content/uploads` via Next optimizer | Public assets, simple caching. |
| Language | Persian RTL preserved; ONYX SHOP branding applied | Zero layout rework. |
| Cutover | Env flag `BACKEND=directus\|woocommerce` | Safe rollback. |
| Infra | Docker Compose, WP:8080, Next:3000, MariaDB internal | Local-first, prod-like enough. |

## 4. Backend integration layer (new)

`src/lib/woocommerce/` (server-only), behind `BACKEND` switch:

- `client.ts` — `wc/v3` fetch wrapper (consumer key/secret, timeout, error mapping).
- `storeApi.ts` — Store API calls (products, cart, checkout, session) + nonce/cookie handling.
- `products.ts` / `cart.ts` / `orders.ts` / `auth.ts` — domain services returning existing
  `Product`/`CartItem`/`Order` UI types (reuse `src/types/index.ts`).
- `mappers.ts` — WooCommerce → UI type mapping (mirrors current `directus/mappers.ts`).
- `env.ts` — reads `WORDPRESS_URL`, `WC_CONSUMER_KEY`, `WC_CONSUMER_SECRET`,
  `NEXT_PUBLIC_SITE_URL`, etc.

Route handlers (`src/app/api/...`) keep their current shapes/URLs where possible so the
frontend doesn't change; their internals dispatch to Directus or WooCommerce by env flag.

## 5. Security

- Secrets server-side only (`WORDPRESS_URL`, `WC_CONSUMER_KEY/SECRET`, WP app passwords).
- Same-origin checks retained on all mutating routes (reuse `src/lib/api/security.ts`).
- Session cookies httpOnly/Secure/SameSite; WP application passwords for any server-to-server
  auth; Store API nonce for customer session.
- Validate/serialize all in/out data; no direct SQL.

## 6. Caching

- Product/catalog reads: `next: { revalidate }` (short) + `unstable_cache`/React cache;
  invalidate on product/order updates via a lightweight revalidate webhook or tag.
- Images: immutable long cache from WP uploads.
- Keep it simple — no Redis.

## 7. What stays vs changes

Stays: all public components, `globals.css`, layout, providers, routing, checkout/cart UX.
Changes: `src/lib/directus/*` → `src/lib/woocommerce/*` behind flag; route-handler
internals; new WooCommerce mapper; remove `/api/assets` + Directus admin routes after
validation; branding strings/assets/metadata/favicon; new Docker + WP config + migration script.

## 8. Explicitly out of scope (v1)

GraphQL, Redis, Elasticsearch, microservices, online payment gateway, reviews, contact form,
refunds UI, i18n, PHP theme, VPS/DNS/Nginx changes.