# ONYX SHOP — Requirements & Discovery Summary

Status: Discovery complete. No implementation started.
Date: 2026-11-17

## 1. Objective

Transform the existing **Luxury Eyewear** Next.js storefront (branded "ناوا") into
**ONYX SHOP**, a production-ready eyewear store that:

- Preserves the current visual design and shopping UX.
- Runs fully locally via **Docker Compose**.
- Is deployable later to the project's own VPS (no VPS work now).
- Replaces the Directus backend with **WordPress + WooCommerce** in a headless setup.

## 2. Confirmed decisions (discovery Q&A)

| # | Topic | Decision |
|---|-------|----------|
| 1 | Storefront integration | **WooCommerce Store API** (`/wp-json/wc/store/v1/*`) for cart/checkout/products/session; **`wc/v3` REST** (server-side, API keys) for admin/ops. |
| 2 | Customer auth | **WordPress-backed session**, exchanged server-side; Next.js keeps its `httpOnly` cookie session. No WooCommerce consumer secret reaches the browser. |
| 3 | Existing Directus catalog data | **One-time scripted migration** into WooCommerce (products, categories, brands, images, variants, pricing). Directus stays read-only until validated. |
| 4 | Admin panel | **Use wp-admin**, retire the custom `/admin/*` panel after migration. |
| 5 | First-release scope | **Core product-to-order flow.** Keep 3D hero, try-on, favorites as-is visually; defer reviews, contact form, and any new backend surfaces. |
| 6 | Payments | **Manual bank transfer** (order → pending → admin confirms in wp-admin). No online gateway in v1. |
| 7 | Language / direction | **Persian RTL preserved.** ONYX SHOP applied as brand name/logo/metadata alongside Persian tagline. No layout rework. |
| 8 | Variants & colors | **WooCommerce variable products**; global `Color` attribute, per-variation price/sale/SKU/stock/image. |
| 9 | Brands | **Native WooCommerce brands** taxonomy (core `product_brand`). No third-party plugin. |
| 10 | Media | Serve images **directly from WordPress uploads** through the Next.js optimizer; drop the Directus `/api/assets` proxy after validation. |
| 11 | Local topology | WordPress **:8080** (`/wp-admin`), MariaDB **internal only**, Next.js **:3000**. |
| 12 | Next in Docker | **Production image** (`next start`), optional dev override. |
| 13 | Cutover | **Env-flag backend switch** (`BACKEND=directus|woocommerce`) for safe rollback. |

## 3. Functional requirements (target)

Core v1 (must work):
1. Products, 2. Categories, 3. Brands, 4. Variations & colors,
5. Pricing + sale pricing, 6. Inventory, 7. Images & galleries,
8. Attributes/specs, 9. Cart, 10. Checkout, 11. Customer accounts,
12. Order creation & tracking, 13. Order admin, 14. Shipping config,
15. Discount coupons, 16. Basic SEO metadata, 17. Homepage banners/promo.

Deferred (v1.1+): online payment gateway, product reviews, contact form, refunds UI,
store-settings surfacing, i18n.

## 4. Non-goals / constraints (strict)

- No VPS access, no production deploy, no production DB changes, no DNS/Cloudflare,
  no Nginx, no prod restarts.
- No destructive migrations. Preserve uncommitted work and rollback options.
- No GraphQL, Redis, Elasticsearch, or microservices unless a demonstrated need arises.
- Do not convert the Next.js app into a PHP theme.
- Do not hardcode the purchased domain — keep it env-configurable.

## 5. Definition of done for v1

- `docker compose up -d --build` starts WP+WooCommerce+MariaDB+Next.
- Directus catalog migrated to WooCommerce with slugs/images preserved.
- Full product→cart→checkout→order flow works locally.
- `BACKEND=woocommerce` storefront verified end-to-end.
- Directus remains untouched and removable only after explicit approval.