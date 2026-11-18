# ONYX SHOP — Existing Project Audit

Status: Audit complete (read-only). No files modified except this doc set.
Date: 2026-11-17

## 1. Repository state

- Branch: `main`, tracking `origin/main`.
- Uncommitted work (MUST be preserved):
  - Modified: `src/app/globals.css`, `src/components/ProductCard.tsx`,
    `src/components/SiteShell.tsx`, `src/context/CartContext.tsx`, `src/types/index.ts`
  - Untracked: `src/components/cart/CartActionToast.tsx`,
    `tests/cart-admin-route.test.tsx`, `tests/cart-feedback.test.tsx`
  - Theme: cart action toast (feedback) + `clearCart` async + ProductCard promise catch.
- `.vercel/project.json` present → currently deployed on **Vercel** (project `luxury-eyewear`).

## 2. Stack

- Next.js **16.4.4** (App Router, `cacheComponents`, `partialPrefetching`).
- React **19.3**, Tailwind **4** (`@tailwindcss/turbopack`), TypeScript 5.
- three.js **0.187** + `@react-three/fiber` 9.8 (3D hero/try-on).
- Tests: Vitest + Testing Library (`npm test`).
- Lint: ESLint 9 flat config.

## 3. Environment variables (names only; no values)

- `.env.local`: `DIRECTUS_URL`, `VERCEL_OIDC_TOKEN`.
- `.env.example`: `DIRECTUS_URL` only (template).
- No `NEXT_PUBLIC_*` vars. All backend calls are server-side.
- `.gitignore` already protects `.env*` (except `.env.example`).

## 4. Design system

- Hand-authored tokens in `src/app/globals.css` (~1000 lines):
  `--black #0c0d0d`, `--charcoal #151716`, `--panel #1b1d1c`, `--line #343735`,
  `--muted #929795`, `--silver #d7d9d5`, `--paper #eeeee9`.
- Vazirmatn variable font (`next/font/google`), Georgia serif for Latin accents.
- Grayscale imagery treatment, hairline borders, editorial spacing.
- `<html lang="fa" dir="rtl">`; wordmark `N` + "ناوا".

## 5. Public routes

`/` (Hero + HomeCatalog + BrandVideoSection + TryOnTeaser)
`/products` (filter by q/category/brand, sort, paginate)
`/product/[slug]`
`/cart`
`/checkout`
`/favorites`
`/try-on`
`/login` `/register` `/forgot-password` `/reset-password` `/verify-email`
`/account` `/account/orders` `/account/settings`
`/admin/login` + `/admin/(panel)/*` (custom admin — to be retired)

## 6. Current backend integration (Directus 11 + `eyewear-commerce` extension)

- Server client: `src/lib/directus/server.ts` — base `DIRECTUS_URL`, `directusRequest`,
  `DirectusError`, 15s timeout, `revalidate` (default 60s), `cache: no-store`.
- Session: `src/lib/directus/session.ts` — cookies `nava_at` (14m) / `nava_rt` (7d),
  httpOnly, SameSite=Lax, secure in prod; refresh-token rotation with in-flight lock.
- Auth routes: `src/app/api/auth/{login,register,forgot,reset,password,logout,me}`.
  Login → Directus `/auth/login`; register → extension `/eyewear-commerce/register`.
- Commerce proxy: `src/app/api/commerce/[...path]` → `${DIRECTUS_URL}/eyewear-commerce/*`
  with same-origin check + `Idempotency-Key` forwarding + 401 retry.
- Catalog service: `src/services/catalog.ts` → `/items/products`, `/items/categories`,
  `/items/brands` with `filter[status]=published`.
- Product mapping: `src/lib/directus/mappers.ts` → `Product` UI type.
- Assets: `src/app/api/assets/[...path]` proxies `${DIRECTUS_URL}/assets/*`
  (auth fallback + content-type allowlist + SVG attachment headers).
- Admin: `/admin/*` ~30 pages + `/api/admin/*` route handlers; server-side role
  detection via Directus policies (`Owner` / `Eyewear Store Manager`) in
  `src/lib/admin/session.ts`, guarded by `src/middleware.ts`.

## 7. Directus data model in use

Products, product_images, product_variants, product_attributes, categories, brands,
orders, order_items, payments, shipments, refunds, customer_profiles,
customer_addresses, carts, cart_items, discounts, shipping_methods, reviews,
store_settings.

## 8. Commerce behaviors to preserve

- Guest cart = localStorage (`nava-eyewear-cart`); logged-in = server cart; merged on login.
- Checkout: address + shipping method + optional discount code; server computes totals;
  **manual bank-transfer** payment (no online gateway). Idempotent order creation.
- Admin order flow: status transitions, shipments, payment review queue, refunds.

## 9. Known backend gaps (from ADMIN_BACKEND_REQUIREMENTS.md)

Production Directus gaps exist (manager image upload perms, `directus_access` read,
analytics endpoint, store settings surfacing, refunds list endpoint). These disappear
by moving to WooCommerce/wp-admin; noted for completeness.

## 10. Infrastructure

- **No Docker** files exist (no Dockerfile, no compose). This is greenfield infra work.
- Local: Node 24 / npm 12 available; Docker 29.9 + Compose 5.7 available.
- Production today: Vercel (Next) + remote Directus at `eyewear.ro6ot.ir`.

## 11. Migration-relevant findings

- Slugs are WooCommerce-compatible (English/latin product slugs in Directus).
- Prices are decimal strings (IRR-style integers) — map to WooCommerce price fields.
- Colors come from variant `attributes.color`; maps cleanly to a global `Color` attribute.
- Images are Directus file IDs → will become WP attachment URLs after migration.