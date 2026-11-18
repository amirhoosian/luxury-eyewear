# ONYX SHOP — Implementation Roadmap & Risk Assessment

Status: Proposed — awaiting approval. No code changed.
Date: 2026-11-17

## Roadmap

### Phase A — Infrastructure (Docker) — no app changes
- `Dockerfile` for Next.js (standalone build, `next start`).
- `docker-compose.yml`: `wordpress` (:8080), `mariadb` (internal), `next` (:3000).
  - Volumes: `db_data`, `wp_data` (wp-content/uploads + plugins).
  - Healthchecks; depends_on ordering.
- `.env.example` (placeholders only): `WORDPRESS_URL`, `WORDPRESS_DB_*`, `WC_CONSUMER_KEY`,
  `WC_CONSUMER_SECRET`, `NEXT_PUBLIC_SITE_URL`, `BACKEND`.
- Update `.gitignore` for `.env` / secrets (already mostly covered).
- **Verify:** `docker compose up -d --build` → WP at :8080/wp-admin, Next at :3000.

### Phase B — WordPress/WooCommerce bootstrap
- WP install + WooCommerce + native brands; set Persian/RTL, currency, permalinks.
- Store settings: shipping zones, manual bank-transfer method, coupons.
- **Verify:** wp-admin loads; WooCommerce active; a test product via wp-admin.

### Phase C — WooCommerce integration layer (behind `BACKEND`)
- `src/lib/woocommerce/*` (client, storeApi, products, cart, orders, auth, mappers, env).
- Reuse `src/types/index.ts` UI types.
- Dispatch in existing route handlers by `BACKEND`.
- **Verify:** unit tests for mappers; storefront reads products from Woo when `BACKEND=woocommerce`.

### Phase D — Migration
- `scripts/migrate-directus-to-woocommerce.mjs` (media, taxonomies, products, variations, coupons, shipping).
- Field-level validation report.
- **Verify:** counts/slug/price/image parity vs Directus.

### Phase E — Storefront cutover + cleanup
- Flip `BACKEND=woocommerce`; run full product→cart→checkout→order flow.
- Serve images from WP uploads; remove `/api/assets` Directus proxy (after validation).
- Retire custom `/admin/*` (redirect to wp-admin or remove after approval).
- Remove Directus code only with explicit approval.

### Phase F — ONYX SHOP branding
- SVG logo (wordmark + mark), favicon, metadata, page titles, WP site title/tagline.
- Keep layout; apply black/charcoal/silver palette consistency (already matches).
- Domain via env only (no hardcode).

### Phase G — Testing & hardening
- WP startup, DB persistence, Woo activation, product CRUD/read, images, filtering,
  variations, cart, checkout/order creation, customer account, admin order mgmt,
  Next integration, responsive.
- Run `npm test`, `npm run lint`, `npm run build`.
- **Do not** report untested as complete.

## Risk assessment

| Risk | Likelihood | Impact | Mitigation |
|------|-----------|--------|------------|
| Store API session/nonce complexity | Med | High | Prototype early; wrap in `storeApi.ts`; keep cookie exchange server-side |
| Migration data fidelity (images/prices/slugs) | Med | High | Idempotent script + field-level validation + rollback flag |
| Scope creep from custom admin removal | Med | Med | Retire admin in a dedicated step, after storefront validated |
| Uncommitted cart-toast work conflicts | Low | Low | Preserve; rebase changes onto current branch carefully |
| Docker/WP plugin version drift | Low | Med | Pin image tags; commit a lockfile of plugin versions |
| Secret leakage | Low | Critical | Server-only env; `.gitignore`; never `NEXT_PUBLIC_*` for secrets |
| Next 16 API differences | Med | Med | Consult `node_modules/next/dist/docs/` per AGENTS.md |
| Payment gateway expectation | Med | Med | v1 is manual bank transfer by explicit decision |
| Performance without cache warm | Low | Low | `revalidate` + image cache; no Redis needed at this scale |

## Definition of done (v1)

`docker compose up -d --build` runs everything; Directus migrated; full product-to-order
flow verified; `BACKEND=woocommerce` proven; Directus untouched & removable only on approval.

## Progress log

- **Phase A (Docker):** Files complete & `docker compose config` valid. **Blocked on host
  btrfs metadata exhaustion** (90% full) — build fails with ENOSPC inside `npm run build`.
  Needs host `btrfs balance`. Deferred per user.
- **Phase B (WP/Woo bootstrap):** `Dockerfile.wordpress` + `docker/wordpress-init.sh`
  written; mu-plugin auth bridge written (`docker/wordpress-mu-plugins/`).
- **Phase C (WooCommerce layer):** DONE (code).
  - `src/lib/woocommerce/env.ts` — env + `BACKEND` switch.
  - `client.ts` — wc/v3 REST (consumer key/secret, server-only).
  - `storeApi.ts` — Store API (cart-token/nonce aware).
  - `session.ts` — JWT session (httpOnly cookie) + auth endpoints.
  - `mappers.ts` — Woo → UI `Product`.
  - `products.ts` — catalog service (Store API), sunglasses-only filter.
  - `categories.ts` — `isSunglassesCategory` (pure).
  - Auth routes (`login/register/me/logout`) dispatch by `BACKEND`.
  - `services/catalog.ts` dispatches by `BACKEND`.
  - 7 new unit tests (mappers + switch); full suite green.

## ONYX SHOP requirements update (2026-11-18)

### 1. Owner SUPER_ADMIN (implemented)
- `docker/wordpress-mu-plugins/onyx-owner-bootstrap.php` — idempotent owner provisioning
  from `ONYX_OWNER_*` constants/env. Creates the owner with `administrator` role (SUPER_ADMIN).
  Never overwrites the password on re-boot. Guard (`map_meta_cap`) prevents any other
  administrator from demoting, deleting, or editing the owner.
- Compose injects owner creds via `WORDPRESS_CONFIG_EXTRA` (server-side, never in browser).
- No generic demo admin created.

### 2. Custom ONYX Admin Dashboard (implemented on WooCommerce)
- The existing premium dark/RTL admin panel is preserved and repointed to WooCommerce.
- New `src/lib/woocommerce/admin/`:
  - `service.ts` — products, variations, taxonomies, orders, customers, coupons, shipping,
    reports, settings, media upload (wc/v3).
  - `guard.ts` — JWT → WordPress role (super_admin/manager) admin access.
  - `mappers.ts` — wc/v3 → AdminProduct/AdminOrder/AdminCustomer/AdminDiscount.
  - `users.ts` — WordPress user management (onyx_manager).
- `src/lib/admin/routes.ts` — `guardAdmin` dispatches by BACKEND; maps super_admin→owner.
- All admin API routes dispatch by `BACKEND`:
  products (list/get/create/update/delete/variants), taxonomies (categories+brands),
  orders (list/get/transition), customers (list/get), discounts (coupons), inventory,
  uploads (WP media library), store-settings, dashboard (real Woo analytics), managers,
  shipping, payment-methods. Reviews/payments queue degrade gracefully under Woo.
- Admin login/shell rebranded to ONYX SHOP.

### 3. Sunglasses-only catalog (implemented)
- Demo/fallback categories converted to sunglass styles (aviator, wayfarer, round, ...).
- `ProductCategory` type = sunglass styles only.
- Storefront filters out optical/prescription categories (`isSunglassesCategory`).
- `docker/seed-sunglasses-catalog.sh` seeds sunglass categories + brands
  (Ray-Ban, Oakley, Gucci, Prada, Dior, Tom Ford) + global attributes
  (frame_shape/material/color, lens_color, uv_protection, gender).
- ProductForm exposes UV protection + gender/style; attributes mapped to Woo.

### 4. Branding ONYX SHOP (implemented)
- Logo + mark SVG (`public/onyx-logo.svg`, `public/onyx-mark.svg`).
- `src/lib/brand.ts` single source of truth; metadata, OG, icons in layout.
- Wordmarks, page titles, footer, admin login/shell updated to ONYX SHOP.
- Domain configurable via `NEXT_PUBLIC_SITE_URL` / `NEXT_PUBLIC_CONTACT_EMAIL`.

### Verification
- `tsc --noEmit`: clean. `npm run lint`: clean. `npm test`: 59 passing.
- `npm run build`: compiles successfully (Next standalone).
- No Docker runtime verification performed (per constraints).