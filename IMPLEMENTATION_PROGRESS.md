# ONYX SHOP — Premium Storefront Implementation

Persistent progress log. Resume from the latest completed phase below.

## Baseline

- Worktree: `/tmp/opencode/onyx-storefront`
- Branch: `feat/premium-storefront`
- Base commit: `ad8765b` (current production: support chat + hero visuals + catalog image fix)
- Production is **not** modified by this work.

## Phase status

### Phase 1 — Homepage sections + Explore entry — COMPLETE
- Commit: `4fed6540dd2cea1604bae42ca5d1646d1b91f896`
- Real-brands strip, benefits strip, latest-arrivals block, `/explore` entry.
- Verification: build passed; UI/hero/footer tests 11/11.

### Phase 2 — Premium product card — COMPLETE
- Commit: `8c337b30a827201a971340ed7e4b4caf20fe2cad`
- Sale/new badges, brand + SKU meta, sale price with struck-through original, quick-add success state, out-of-stock handling.
- Product type + Woo/Directus mappers expose `sku` and `isNew` (45-day window).
- Verification: build passed; 11/11 tests.

### Phase 3 — Explore filters/sorting/search — COMPLETE
- Commit: `d61ec790dcf38cb0fe2d2623c233f10046385d35`
- Filters: search, category, brand, price range, sale-only, in-stock.
- Sorting: newest, price asc/desc, popularity (best-selling), featured.
- URL query state, active chips, clear-all, result count, pagination; `/products` and `/explore` share one loader.
- Verification: build passed; 14 focused tests passed.

### Phase 4 — Product gallery + hover zoom + lightbox — COMPLETE
- Commit: `c5334d400cd1fe3421970946b26e4504f12a2459`
- Prev/next controls, cursor-following 2.2× magnifier on desktop, full-screen lightbox (Esc/arrow keys, backdrop close), touch swipe, thumbnail selection, graceful empty state.
- Verification: build passed; 17 focused tests passed.

### Phase 5 — Cart / shopping flow polish — COMPLETE
- Commit: `cd779ef63b30a84eb0d83ea5e529499e32e602f6`
- Continue-shopping links (empty cart + summary) and per-line out-of-stock feedback. Existing add/remove/quantity/subtotal/checkout behavior preserved.
- Files: `src/components/CartDrawer.tsx`, `src/app/cart-extras.css`, `src/app/layout.tsx`.
- Verification: build passed; 17 focused tests passed.

### Phase 6 — Responsive polish + production build
- In progress.

## Next step

Run the dev server against the public WooCommerce Store API (read-only) and capture 1440/768/390 screenshots of the homepage, Explore page and product detail page; inspect, fix any layout issues, then run the final production build and commit.