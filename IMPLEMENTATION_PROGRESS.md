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
- Verification: build passed; UI/hero/footer tests 11/11.

### Phase 3 — Explore filters/sorting/search — COMPLETE
- Commit: `d61ec790dcf38cb0fe2d2623c233f10046385d35`
- Filters: search, category, brand, price range (min/max), sale-only, in-stock.
- Sorting: newest, price asc/desc, popularity (best-selling), featured.
- URL query state, active filter chips, clear-all, result count, pagination; `/products` and `/explore` share one loader.
- Files: `src/types/index.ts`, `src/services/catalog.ts`, `src/lib/woocommerce/products.ts`, `src/components/catalog/CatalogData.tsx`, `src/components/catalog/ProductCatalogView.tsx`, `src/app/products/page.tsx`, `src/app/explore/page.tsx`, `src/app/catalog-extras.css`, `src/app/layout.tsx`, `tests/explore-filters.test.ts`.
- Verification: build passed; 14 focused tests passed (incl. new Store API query-mapping test).

### Phase 4 — Product gallery + hover zoom + lightbox
- Not started.

### Phase 5 — Cart / shopping flow polish
- Not started.

### Phase 6 — Responsive polish + production build
- Not started.

## Next step

Start Phase 4: upgrade `ProductGallery` with previous/next navigation, a full-screen lightbox, and cursor-following hover zoom on desktop (with touch-friendly behavior on mobile); then build, test and commit.