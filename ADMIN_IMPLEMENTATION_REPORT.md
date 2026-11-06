# ADMIN_IMPLEMENTATION_REPORT.md

Luxury Eyewear (ناوا) — Admin Panel & Storefront Finalization
Date: 2026-11-06 · Branch: `main` (uncommitted working tree)

## 1. Features fully implemented (verified against the live backend)

All admin data flows through **curated, role-aware Next.js Route Handlers** (`/api/admin/*`).
The browser never talks to Directus directly; tokens stay in HttpOnly cookies
(`nava_at` / `nava_rt`), and the role check is fully server-side.

### Admin authentication & authorization
- `/admin` gate (middleware) allows only users whose **policies** carry
  `admin_access: true` (Owner) or the policy named `Eyewear Store Manager`
  (Manager) — mirroring the backend extension's own `requireStaff` logic
  (`extensions/endpoints/eyewear-commerce/index.js:72-79`).
  Directus-11 quirk handled and verified live: a Manager token cannot read
  `directus_access` (403), so the server falls back to the role **name** read
  from `/users/me?fields=role.id,role.name`.
- `/admin/login`: dedicated admin login screen. On submit it (1) logs in via the
  existing `/api/auth/login`, then (2) verifies admin role via `/api/admin/session`;
  non-admin users get an explicit access-denied notice (`?denied=1`).
- Authenticated Customer hitting `/admin` → redirected to `/admin/login?denied=1`
  (verified: `307`).
- Anonymous user hitting `/admin` → `/admin/login?redirect=/admin` (verified: `307`).
- Customer calls to `/api/admin/*` → `403` (verified).
- Logout invalidates the session through the existing `/api/auth/logout`.
- No tokens in `localStorage`, no client-side role checks, no hardcoded credentials.
  Owner/Manager/Customer roles come from the backend's `bootstrap-commerce` setup.

Files: `src/middleware.ts`, `src/lib/admin/session.ts`, `src/app/admin/login/page.tsx`,
`src/components/admin/AdminLoginForm.tsx`, `src/app/api/admin/session/route.ts`,
`src/app/admin/(panel)/layout.tsx` (server gate + role provider).

### Admin shell (role-aware navigation)
- Sidebar with: Dashboard, Products, Categories & Brands, Orders, Customers,
  Reviews, Discounts, Shipping, Store Settings (Owner only), Managers (Owner only).
- Sections hidden per role client-side; every API route re-checks server-side.
- Toast notifications, loading/empty/error/retry states everywhere.

Files: `src/components/admin/AdminShell.tsx`, `src/components/admin/ui.tsx`,
`src/app/admin/layout.tsx`.

### Dashboard (real data only)
- Revenue (sum of `paid`→terminal order totals), today's orders, payments awaiting
  review, orders in processing, customer/product counts — from
  `GET /eyewear-commerce/operations/summary` + Directus `orders`/`products`/
  `customer_profiles`.
- Recent orders (real rows with real customer names), low-stock products
  (`stock_quantity ≤ 5`), best-sellers **computed from `order_items` aggregation**,
  newest customers.
- No fabricated numbers; when no sales data exists the section shows an empty state.

File: `src/app/api/admin/dashboard/route.ts`, `src/app/admin/(panel)/page.tsx`.

### Product management (highest priority)
- `/admin/products`: search, status filter, pagination, real thumbnails, price with
  sale-price stack, stock, publication status, archive action (soft — sets
  `status: archived`; hard delete is intentionally not offered because paid-order
  immutability triggers exist in the backend).
- `/admin/products/new` and `/admin/products/[id]`: guided Persian form covering the
  real schema: `name_fa/name_en`, `slug`, `sku`, descriptions, `price`, `sale_price`,
  `category_id`, `brand_id`, `status` (draft/published), `availability`
  (`in_stock|out_of_stock|preorder` — backend enum), `is_featured`,
  `frame_material/frame_shape/lens_type/lens_color/frame_color/target_audience`,
  `main_image` + gallery.
- Image management: multi-file upload → Directus `POST /files` into the public
  `store-media` folder (Owner only — verified that the Manager policy cannot upload:
  Manager `directus_files` create is restricted to the `payment-receipts` folder;
  Managers can still reorder/delete gallery rows since `product_images` CRUD is
  granted to them). Preview, reorder, alt-text, "first image = main image".
  Validation: type (JPEG/PNG/WebP/GIF/SVG) and size (≤ 8 MB) with Persian errors.
- Stock changes go **only** through the extension endpoint
  `POST /eyewear-commerce/inventory/adjustments` with a required reason
  (server generates the 16-128 char Idempotency-Key). Direct `stock_quantity`
  writes are stripped from the payload for Managers (backend field restriction)
  and offered to the Owner only through the same audited path.
- Verified live: stock adjustment persisted (`5 → 8` on local product 66) and the
  movement was recorded server-side.

Files: `src/app/api/admin/products/*`, `src/app/api/admin/uploads/route.ts`,
`src/app/api/admin/inventory/adjustments/route.ts`, `src/components/admin/ProductForm.tsx`,
`src/components/admin/ProductImages.tsx`, `src/lib/admin/queries.ts`.

### Categories & brands
- List with published-product counts, create, rename, show/hide
  (`published`/`draft`), delete **blocked when products reference them**
  (`409` with Persian guidance) — verified contract via `products` filter probe.

Files: `src/app/api/admin/taxonomies/*`, `src/app/admin/(panel)/categories/page.tsx`.

### Orders & manual card-to-card payment review
- `/admin/orders`: live **review queue** (`GET /eyewear-commerce/payments/review-queue`)
  showing amount, customer transfer reference and submission time; Approve (with
  `window.confirm`) or Reject (reason required, shown to the customer) via
  `POST /eyewear-commerce/payments/:id/review`. Order list with status filter,
  pagination, real customer names (Manager sees profile names; e-mail is hidden —
  Managers lack `directus_users` read, verified live).
- `/admin/orders/[id]`: items, subtotal/discount/shipping/total, customer contact,
  shipping-address snapshot, payment history with receipt image link
  (`/api/assets/:file_id` proxy), shipment records with tracking numbers, refunds
  list, and the **backend-enforced status transitions only**
  (`pending_payment/payment_review → cancelled`, `paid → processing → shipped →
  delivered` via `POST /eyewear-commerce/orders/:id/transition`). The UI never
  writes order status directly to the collection.
- Shipment registration (`POST /eyewear-commerce/orders/:id/shipments`) for orders
  in `processing`.
- **End-to-end verified on the local backend**: customer checkout (order
  `EW-20261106192734-3AB4B2A56142`, total ۴٬۹۶۵٬۰۰۰), receipt upload, payment
  submission → `awaiting_review`; admin UI approve → payment `approved` with
  `reviewed_at` recorded, order `paid` (extension consumed stock: movement `-2`),
  then UI transitions `paid → processing → shipped` with tracking
  `SMOKE-TRK-0001`.

Files: `src/app/api/admin/orders/**`, `src/app/api/admin/payments/**`,
`src/app/admin/(panel)/orders/**`.

### Customers
- List from `customer_profiles` with search; detail page: contact info, addresses,
  order count and total spending computed from real orders. E-mail is shown to the
  Owner only. No password exposure — passwords are never read or displayed; no
  admin password change is offered.

Files: `src/app/api/admin/customers/**`, `src/app/admin/(panel)/customers/**`.

### Reviews moderation
- `product_reviews` list filtered by `pending/published/rejected`, product link,
  rating stars, approve/reject/delete (with two-step confirmation). Backed by
  Directus item writes the Manager/Owner policies already grant.

Files: `src/app/api/admin/reviews/**`, `src/app/admin/(panel)/reviews/page.tsx`.

### Coupons / discounts
- Create (`code`, `percentage|fixed`, value, minimum order value, expiry, total and
  per-customer usage caps), activate/deactivate, delete; usage counters displayed.
- Value semantics verified against the extension: percentages are plain
  (`10.50` = 10.5%); the API validates `0 < percentage ≤ 100`.

Files: `src/app/api/admin/discounts/**`, `src/app/admin/(panel)/discounts/page.tsx`.

### Shipping methods
- CRUD over `shipping_methods` (code, Persian/English names, cost, estimated days,
  active toggle) — the same collection the storefront checkout reads.

Files: `src/app/api/admin/shipping-methods/**`, `src/app/admin/(panel)/shipping/page.tsx`.

### Store settings (Owner only)
- Payment methods display — bank details are **not** shown or editable from the UI
  (they live in server env vars `BANK_TRANSFER_*`; fail-closed on the backend).
- Store contact settings (`store_contact_email`, `store_contact_phone`,
  `store_address`, `store_support_hours`) stored in the private `store_settings`
  collection (Owner-only policy).

Files: `src/app/api/admin/store-settings/route.ts`,
`src/app/api/admin/payment-methods/route.ts`, `src/app/admin/(panel)/settings/page.tsx`.

### Manager administration (Owner only)
- List users of role `Eyewear Store Manager`, create managers (email, initial
  password with the same 12-char/letter+digit policy as customer signup, names),
  activate/suspend. **Role assignment is fixed to the Manager role** — the API has
  no path that could grant Owner permissions, and it refuses to touch non-Manager
  users (`403`).

Files: `src/app/api/admin/managers/**`, `src/app/admin/(panel)/managers/page.tsx`.

### Customer account experience
- `/account/orders` now has an expandable **order detail** view (real data):
  line items with SKU, quantities, unit/line prices, totals breakdown, payment
  status (incl. `awaiting_review` and rejection notes) and shipment tracking —
  via the existing same-origin commerce proxy
  (`/api/commerce/orders/:id`, `/payments`, `/tracking`).
- Profile editing, addresses, password change and logout were already wired to the
  backend and remain untouched.
- Favorites remain localStorage-based; the backend has favorites endpoints but
  switching the storefront to server favorites is a storefront behavior change that
  was deliberately not made in this task (documented in §3 of the requirements file).

File: `src/components/account/OrdersPanel.tsx`.

### 3D hero background removal
- Inspected the scene (`src/components/hero/*`): the WebGL scene contains **only**
  the glasses mesh, its lights (kept, needed to present the glasses), the invisible
  `RoomEnvironment` IBL (kept — material reflections) and the soft contact shadow
  (kept — grounds the glasses). There is no background geometry/floor/wall to
  delete in 3D.
- The decorative element was the CSS radial-gradient wash behind the canvas;
  `.hero-stage` now uses the neutral panel background only. The model, fallback
  poster, interactions and frameloop pause behavior are untouched.

File: `src/app/globals.css` (`.hero-stage` rule).

## 2. Features partially implemented
- **English localization**: the project has no i18n architecture (no locale routing,
  no message catalogs — the storefront itself is Persian-only). New admin pages
  follow the existing convention (Persian-first, RTL) instead of inventing a
  parallel system. Documented in ADMIN_BACKEND_REQUIREMENTS.md §6.
- **Product attributes editor** (`product_attributes` collection exists and is
  Manager-writable): not exposed in the form; the six frame/lens columns cover the
  storefront's specification display. Noted as a small follow-up.
- **Product variants**: variant metadata (SKU, names, price, color) is supported by
  API routes (`/api/admin/products/[id]/variants`, `/api/admin/variants/[id]`) but
  the form UI currently manages images/stock only; the storefront maps variants to
  colors. The UI wiring is a follow-up.

## 3. Backend limitations encountered (full detail in ADMIN_BACKEND_REQUIREMENTS.md)
1. No staff orders-by-id expansion of customer e-mail for Managers (by design) —
   handled by role-aware joins.
2. Manager cannot upload product images (policy restricts `directus_files` create
   to `payment-receipts`).
3. No analytics endpoint beyond `/operations/summary` — revenue/best-sellers are
   computed from raw rows.
4. No store-settings consumption by the storefront yet (`store_settings` is stored
   but no storefront section reads it).
5. Manager cannot read `directus_access` in Directus 11 — resolved server-side via
   role-name fallback.

## 4. Files created / modified
Created (41 files):
- `src/lib/admin/{session,queries,routes,labels}.ts`
- `src/types/admin.ts`, `src/services/admin.ts`
- `src/app/api/admin/**` (19 route files): session, dashboard, products,
  products/[id], products/[id]/variants, variants/[id], uploads, taxonomies,
  taxonomies/[id], orders, orders/[id], orders/[id]/transition,
  orders/[id]/shipments, payments/queue, payments/[id]/review, customers,
  customers/[id], reviews, reviews/[id], discounts, discounts/[id],
  shipping-methods, shipping-methods/[id], inventory/adjustments, managers,
  managers/[id], store-settings, payment-methods
- `src/app/admin/{layout.tsx,login/page.tsx}` and `src/app/admin/(panel)/**`
  (12 pages: dashboard, products, products/new, products/[id], categories, orders,
  orders/[id], customers, customers/[id], reviews, discounts, shipping, settings,
  managers)
- `src/components/admin/{AdminShell,AdminLoginForm,ProductForm,ProductImages,ui}.tsx`
- `tests/admin.test.tsx` (rewritten), three `ADMIN_*.md` reports

Modified:
- `src/middleware.ts` (role gate rewrite), `src/lib/directus/session.ts`
  (serialized token refresh + fail-safe cookie writes), `src/app/globals.css`
  (admin UI additions + hero background cleanup),
  `src/components/account/OrdersPanel.tsx` (order details)
Deleted (demo-era code): `src/app/admin/page.tsx`, `src/components/admin/AdminDashboard.tsx`,
`src/components/admin/AdminNavIcon.tsx`, `src/data/admin.ts`.

## 5. API endpoints used
Extension (`requireStaff`): `operations/summary`, `payments/review-queue`,
`payments/:id/review`, `orders/:id/transition`, `orders/:id/shipments`,
`inventory/adjustments`.
Directus REST (with session token): `items/{products, product_images, categories,
brands, product_variants, product_reviews, orders, order_items, payments,
shipments, refunds, customer_profiles, customer_addresses, discounts,
shipping_methods, payment_methods, store_settings}`, `files` (upload, store-media
folder), `folders`, `users/me`, `users`, `roles`, `access`.
All through server-side code; browser only sees same-origin `/api/admin/*`,
`/api/auth/*`, `/api/commerce/*`, `/api/assets/*`.

## 6. Security & permission behavior
- Role resolution is server-only, per request, matching the backend's own rule
  (`admin_access` policy → Owner; policy name `Eyewear Store Manager` → Manager).
- Every `/api/admin/*` route: same-origin check → session check → role check →
  operation-specific checks (owner-only guards for store settings and managers;
  payload allowlists so Managers can never write `stock_quantity`).
- The admin never writes order status/payment status directly; all state changes go
  through the extension's enforced transitions, so totals stay immutable after
  `paid`.
- Payment approval requires explicit confirmation; rejection requires a reason;
  neither is possible merely because a receipt image exists.
- Verified: Customer → admin pages 307 (denied), Customer → admin APIs 403,
  anonymous → 307 (login redirect).

## 7-9. Tests / build / known issues
See `ADMIN_TEST_REPORT.md`. Known issues are listed there (§5).

## 10. Remaining actions for the store owner
1. Run `bootstrap-commerce.mjs` on the production backend (Owner role + Manager
   role/policy + customer role), then provision the Owner account via
   `provision-owner.mjs`.
2. Set `DIRECTUS_URL` in the Vercel environment (note: local `.env.local` currently
   points to `https://eyewear.ro6ot.ir` — flip per environment).
3. Configure `BANK_TRANSFER_*` env vars so card-to-card payments are `configured`.
4. Set `CORS_ORIGIN` on the backend to include the final storefront domain.
5. Move production product images into the `store-media` folder (they currently
   403 outside it).

## 11. Local verification
```bash
cd /home/amirdev/Documents/work/luxury-eyewear
npm install
npm run build
DIRECTUS_URL=http://127.0.0.1:8055 npm run start   # local Docker Directus
# open http://localhost:3000/admin  → admin login screen
```
Local backend: `cd luxury-eyewear-backend && docker compose up -d` and run
`node scripts/bootstrap.mjs && node scripts/bootstrap-commerce.mjs` once, then
`node scripts/provision-owner.mjs`.

## 12. Release
Implemented scope was committed as `8b95fb8` (2026-11-06), pushed to
`amirhoosian/luxury-eyewear` `main`, and deployed to Vercel Production
(deployment READY, alias https://luxury-eyewear.vercel.app). Post-deployment
smoke tests passed — see `PRODUCTION_RELEASE_REPORT.md`.
