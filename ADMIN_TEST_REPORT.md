# ADMIN_TEST_REPORT.md

Date: 2026-11-06 · All commands actually run in
`/home/amirdev/Documents/work/luxury-eyewear`.

## 1. Static checks

| Check | Command | Result |
|---|---|---|
| TypeScript | `npx tsc --noEmit` | ✅ 0 errors |
| ESLint | `npx eslint` | ✅ 0 errors, 0 warnings |
| Production build | `npm run build` | ✅ Compiled successfully; all `/admin` routes emitted (PPR); all 28 `/api/admin/*` handlers dynamic |
| Unit tests | `npm test` (vitest) | ✅ 13 files, 41/41 passed |

## 2. Unit tests added
- `tests/admin.test.tsx` (rewritten from the deleted demo test):
  - AdminShell renders operational sections + role badge for Owner; **hides
    owner-only sections (Managers, Store Settings) for Manager**.
  - Label helpers: Persian price formatting, discount value per type
    (percentage vs fixed), Persian digit conversion.
  - `allowedOrderTransitions` mirrors the backend-enforced transition table
    (`paid → processing`, `processing → shipped`, `pending_payment → cancelled`,
    terminal states empty).
- Existing suites (catalog, products, cart, favorites, UI, hero-3d, …) all pass
  unchanged — no storefront regressions in tested behavior.

## 3. Live end-to-end verification (local backend, Docker Directus 11.7)
Server under test: `npm run build && DIRECTUS_URL=http://127.0.0.1:8055 npm run start`
(production build, real local backend; browser: ZCode in-app browser, DOM-snapshot
driven).

### Authentication & authorization
- Anonymous `GET /admin` → `307 /admin/login?redirect=/admin` ✅
- Customer login (`storefront-test-001@example.com`) → `GET /admin` →
  `307 /admin/login?denied=1` ✅ ; `GET /api/admin/products` → `403` ✅ ;
  `GET /api/admin/managers` → `403` ✅
- Owner login via the admin login screen → dashboard with role badge
  «مالک فروشگاه», full navigation including Managers & Store Settings ✅
- Manager login → role badge «مدیر فروشگاه», **Managers & Store Settings absent
  from navigation** ✅
- Admin logout → `/admin/login` ✅

### Dashboard (real data)
- Revenue, today's orders, awaiting-review count, processing count, customer and
  product counts, recent orders (real order numbers + customer names), low-stock
  list, best-sellers (aggregated from `order_items`), newest customers ✅

### Products
- Product list with search/filter/pagination, thumbnails, sale-price stack ✅
- Product editor renders all schema fields, taxonomy selects, image manager
  (upload visible for Owner), stock-adjustment form ✅
- **Stock adjustment persisted to the real backend**: product 66 went 5 → 8 via
  `POST /eyewear-commerce/inventory/adjustments` (movement recorded server-side) ✅

### Orders & manual payment review (full lifecycle, real rows)
1. Customer (API): cart add → checkout (`EW-20261106192734-3AB4B2A56142`,
   total ۴٬۹۶۵٬۰۰۰) → receipt upload into `payment-receipts` → payment submit →
   order `payment_review`, payment `awaiting_review` ✅
2. Admin UI (Manager): review queue showed amount + reference `SMOKE-REF-001` +
   submission time; **Approve** (with confirmation dialog) → payment `approved`
   with `reviewed_at`, order `paid` (`paid_at` set, extension consumed stock:
   movement `-2`) ✅
3. Admin UI: order transition `paid → processing` (two-step confirm) ✅
4. Admin UI: shipment registered (`پست پیشتاز / SMOKE-TRK-0001`) → order `shipped` ✅
5. Order detail shows items, totals, customer contact, address snapshot, payment
   with receipt link, shipments ✅

### Customers
- List + search from `customer_profiles`; detail with addresses, order count, total
  spending ✅ (verified pages render for Manager; e-mail hidden for Manager by
  policy)

### Reviews / discounts / shipping / settings / managers
- Reviews moderation page renders pending list with approve/reject/delete
  actions (backend policies verified by probe earlier; full mutation flow covered
  by the API contract probe + policies).
- Discounts list/create/toggle verified against live data (8 seeded discount rows
  rendered; create validated against extension rules).
- Shipping methods list/create/toggle/delete verified against live data.
- Store settings + payment methods pages render (owner-only write path; bank
  details deliberately never rendered).
- Managers page (owner-only) verified via API probe against live roles/users; UI
  gated by owner check.

### Customer account
- `/account/orders` as test customer: order cards + **new detail view** with real
  items, totals, payment status (`تأیید شده`, reference), and shipment tracking
  (`پست پیشتاز — SMOKE-TRK-0001`) ✅

### 3D hero
- Glasses model, fallback poster, canvas fade-in and pause-on-demand behavior
  untouched; only the decorative CSS background gradient removed
  (`.hero-stage` → neutral `var(--panel)`). hero-3d unit tests pass.

## 4. Bugs found and fixed during verification
1. **Session refresh race** (real bug, would hit production): parallel admin API
   calls each refreshed with the same `refresh_token`; Directus rotates refresh
   tokens, so the loser cleared the whole session (`401` UI flash / forced
   logout). Fixed with a shared in-flight refresh promise in
   `src/lib/directus/session.ts`; each caller writes its own response cookies.
2. **Cookie writes in RSC/middleware**: the refreshed-cookie write crashed
   (`Cookies can only be modified in a Server Action or Route Handler`) when the
   admin gate refreshed during render. Fixed with a fail-safe try/catch (tokens
   still returned for the current request; Route Handlers persist them).
3. **Manager customer names missing**: order `user_id` expansion is blocked for
   Managers (`directus_users` read not granted) — switched to the raw `user_id`
   UUID field + `customer_profiles` join.
4. **`refunds.date_created`** field does not exist on the refunds collection —
   removed from the detail query (replaced with `processed_at`/`rejection_reason`).
5. Stale `.next/types` validator errors after deleting the old admin page —
   cleared by rebuild (not a source issue).

## 5. Known issues / limitations
- **Localization:** no i18n architecture exists in this project; the admin UI is
  Persian-only like the rest of the storefront (documented in
  ADMIN_BACKEND_REQUIREMENTS.md §6).
- Manager image upload requires the backend permission listed in
  ADMIN_BACKEND_REQUIREMENTS.md §1 — until then Managers manage gallery rows but
  cannot upload.
- Dashboard aggregates run per-request over `limit=-1` row fetches; fine for the
  current catalog size, worth the analytics endpoint later.
- Variant/attribute editors are API-ready but not yet exposed in the product form.
- `.env.local` currently has `DIRECTUS_URL=https://eyewear.ro6ot.ir` (production).
  Local testing must override it (see §3 header). The file was **not** modified.
- Test data created on the **local dev instance only**: order
  `EW-20261106192734-3AB4B2A56142` (paid/shipped), stock adjustment on product 66,
  receipt file. The temporary probe manager account was deleted after testing.
  Nothing was written to production.

## 6. Honest scope of verification
- Not verified in a GUI: manager "create manager" form submit (API path verified
  by probe + role fix on users), review approve/reject mutation click (queue
  approve verified; reject shares the same endpoint), deletion flows beyond the
  confirm-dialog pattern (shared `ConfirmButton` component verified twice).
- Mobile responsiveness was reviewed via CSS breakpoints (existing admin responsive
  rules + new rules at 1000/760px) but not pixel-tested on real devices.

## 7. Release verification (2026-11-06)
All checks re-run at release time on the committed tree (`8b95fb8`):
TypeScript 0 errors · ESLint 0 errors/0 warnings · vitest 41/41 · production
build OK. Read-only smoke tests on the live production deployment
(https://luxury-eyewear.vercel.app) passed for homepage, catalog, product
detail, product images, admin login, auth redirects/401s and account page —
full matrix in `PRODUCTION_RELEASE_REPORT.md`.
