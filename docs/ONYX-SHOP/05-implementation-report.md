# ONYX SHOP — Implementation Report (2026-11-18)

Scope: final requirements update — Owner SUPER_ADMIN, custom ONYX admin dashboard on
WooCommerce, sunglasses-only catalog, ONYX SHOP branding. All work local, no Docker run,
no production changes, no btrfs/Docker operations.

## 1. What was implemented

### 1.1 Owner SUPER_ADMIN account
- `docker/wordpress-mu-plugins/onyx-owner-bootstrap.php`
  - Idempotent provisioning of ONE owner from `ONYX_OWNER_EMAIL/USERNAME/PASSWORD`
    (constants injected via `WORDPRESS_CONFIG_EXTRA`, or env fallback).
  - Creates the owner with the `administrator` role (= SUPER_ADMIN).
  - Never overwrites the password on re-boot (non-destructive, idempotent).
  - Never creates a generic demo admin.
  - `map_meta_cap` guard: no other administrator can demote, delete, edit, or
    change the owner's role/password. The owner may act on itself.
- `docker-compose.yml` injects owner creds server-side via `WORDPRESS_CONFIG_EXTRA`
  (never exposed to the browser).
- `.env.example` documents `ONYX_OWNER_*` placeholders only.

### 1.2 Custom ONYX Admin Dashboard (WooCommerce-backed)
The existing premium dark/RTL admin panel is preserved and repointed to WooCommerce
(via `BACKEND=woocommerce`). New `src/lib/woocommerce/admin/`:
- `service.ts` — real wc/v3 CRUD: products (+variations), categories/brands,
  orders (+status), customers, coupons, shipping, sales overview, store settings,
  and media upload (WP Media Library).
- `guard.ts` — JWT session → WordPress role (`super_admin` | `manager`); role checked
  server-side against `/wp/v2/users/me?context=edit`.
- `mappers.ts` — wc/v3 → `AdminProduct`/`AdminOrder`/`AdminCustomer`/`AdminDiscount`.
- `users.ts` — WordPress user management for `onyx_manager` managers (owner excluded).
- `src/lib/admin/routes.ts` — `guardAdmin` now dispatches by `BACKEND` and maps
  super_admin→owner; WcApiError statuses surfaced correctly.
- `src/lib/woocommerce/admin/guard.ts` + headless-auth mu-plugin create `onyx_manager`
  role (managers manage products/orders/coupons but not users/settings).

Admin API routes updated to dispatch by BACKEND (WooCommerce path implemented):
products (list/get/create/update/archive/variants), taxonomies (categories+brands),
orders (list/get/status transition), customers (list/get), discounts (coupons CRUD),
inventory adjustments, uploads, store-settings, dashboard (real analytics), managers,
shipping-methods, payment-methods. Reviews & payments queue degrade gracefully under Woo
(clear note, empty data) since those are wp-admin/gateway concerns.

### 1.3 Sunglasses-only catalog
- `src/data/products.ts` demo categories converted to sunglass styles.
- `src/types/index.ts` `ProductCategory` = sunglass styles only.
- `src/lib/woocommerce/categories.ts` — pure `isSunglassesCategory` filter; storefront
  filters out optical/prescription categories.
- `docker/seed-sunglasses-catalog.sh` — idempotent seed of sunglass categories
  (aviator, wayfarer, round, cat-eye, oversized, square, rectangle, sport, shield),
  brands (Ray-Ban, Oakley, Gucci, Prada, Dior, Tom Ford), and global attributes
  (frame_shape/material/color, lens_color, uv_protection, gender).
- `ProductForm` exposes UV protection + gender/style; products routes map flat fields
  to WooCommerce attributes.

### 1.4 ONYX SHOP branding
- `public/onyx-logo.svg`, `public/onyx-mark.svg` (original SVG assets).
- `src/lib/brand.ts` single source of truth; root layout metadata (title template,
  OG, icons).
- Wordmarks (navbar, footer, auth, admin), page titles, footer email → ONYX SHOP.
- Domain configurable via `NEXT_PUBLIC_SITE_URL` / `NEXT_PUBLIC_CONTACT_EMAIL` (no
  hardcoded purchased domain).

### 1.5 Existing (prior) WooCommerce layer retained
`src/lib/woocommerce/{env,client,storeApi,session,mappers,products}.ts` and auth route
dispatch from the earlier phase remain and are used by the storefront.

## 2. Changed / added files (summary)

New:
- `src/lib/woocommerce/admin/{service,guard,mappers,users}.ts`
- `src/lib/woocommerce/categories.ts`
- `src/lib/brand.ts`
- `docker/wordpress-mu-plugins/onyx-owner-bootstrap.php`
- `docker/seed-sunglasses-catalog.sh`
- `public/onyx-logo.svg`, `public/onyx-mark.svg`
- tests: `woocommerce-admin-mappers.test.ts`, `sunglasses-filter.test.ts`

Modified (highlights):
- `src/lib/admin/routes.ts` (backend dispatch), `src/lib/admin/labels.ts` (Woo statuses)
- all `src/app/api/admin/**/route.ts` (WooCommerce dispatch + sunglasses attrs)
- `src/types/{index,admin}.ts`, `src/data/products.ts`
- `src/components/admin/ProductForm.tsx` (UV/gender), AdminShell, AdminLoginForm
- branding across components/pages; `src/app/layout.tsx` metadata
- `docker-compose.yml` (owner env), `.env.example`, `README.md`, `eslint.config.mjs`
- `docs/ONYX-SHOP/04-roadmap-risks.md`

Preserved: all originally uncommitted work (cart toast, CartContext feedback,
CartActionToast, tests) — unchanged.

## 3. Test results (actually run)
- `npx tsc --noEmit` → **clean** (exit 0).
- `npm run lint` → **clean** (0 errors, 0 warnings).
- `npm test` → **18 files, 59 tests, all passing**.
- `npm run build` → **compiles successfully** (Next standalone output produced).

No runtime/WordPress verification was performed (Docker was not run, per constraints).
PHP files were not lint-checked (no PHP CLI on host; they run inside the WordPress image).

## 4. Remaining blockers / not done
- **Docker build blocked on host**: btrfs metadata ~90% full → `docker compose build`
  fails with ENOSPC during `npm run build`. Needs a host `btrfs balance` (requires
  user sudo). No Docker/btrfs action taken per instructions.
- **Runtime verification pending**: WordPress/WooCommerce startup, owner bootstrap,
  WooCommerce activation, real product/order/cart/checkout flows — must be verified
  once the stack runs.
- **Directus untouched**: still default (`BACKEND=directus`). Migration/removal not done.
- **Deferred Woo gaps**: product reviews & manual payment queue return graceful stubs
  under Woo (managed in wp-admin / gateways). Shipping-method create/edit is zone-based
  and points to wp-admin.

## 5. Future verification commands (once Docker is runnable)
```bash
docker compose up -d --build
docker compose ps
docker compose logs -f wordpress wp-init
# WordPress: http://localhost:8080/wp-admin  (owner SUPER_ADMIN login)
# Storefront: http://localhost:3000
# Then in wp-admin: WooCommerce > Settings, create a product, place a test order.
# Flip storefront backend:
#   set BACKEND=woocommerce in .env, docker compose up -d next
# Run the admin dashboard at http://localhost:3000/admin (login as owner).
```

## 6. Definition-of-done status
- Requirements summary, ADR, audit, migration plan, Docker env, roadmap, risks: delivered
  under `docs/ONYX-SHOP/`.
- Owner SUPER_ADMIN, custom admin dashboard (WooCommerce), sunglasses-only, branding:
  implemented in code and unit-tested.
- Runtime verification: pending a working Docker host.