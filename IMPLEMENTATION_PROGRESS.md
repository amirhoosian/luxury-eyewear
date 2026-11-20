# ONYX SHOP — Premium Storefront Implementation

Persistent progress log. All planned phases are complete.

## Baseline

- Worktree: `/tmp/opencode/onyx-storefront`
- Branch: `feat/premium-storefront`
- Base commit: `ad8765b` (current production: support chat + hero visuals + catalog image fix)
- Production is **not** modified by this work. Nothing was deployed.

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
- Verification: build passed; 14 focused tests passed (incl. Store API query-mapping test).

### Phase 4 — Product gallery + hover zoom + lightbox — COMPLETE
- Commit: `c5334d400cd1fe3421970946b26e4504f12a2459`
- Prev/next controls, cursor-following 2.2× magnifier on desktop, full-screen lightbox (Esc/arrow keys, backdrop close), touch swipe, thumbnail selection, graceful empty state.
- Verification: build passed; 17 focused tests passed.

### Phase 5 — Cart / shopping flow polish — COMPLETE
- Commit: `cd779ef63b30a84eb0d83ea5e529499e32e602f6`
- Continue-shopping links (empty cart + summary) and per-line out-of-stock feedback. Existing add/remove/quantity/subtotal/checkout behavior preserved.
- Verification: build passed; 17 focused tests passed.

### Phase 6 — Responsive polish + production build — COMPLETE
- Commit: `43ae0025778c3035bc3257be9078fec71faf97f7`
- Brand strip: 5-column desktop grid, 3-column tablet, horizontal scroll on mobile (no orphan row).
- Final `npm run build` passed.
- Visual QA at 1440 / 768 / 390 using the public WooCommerce Store API over a read-only SSH tunnel:
  - Homepage: 5 sunglasses pairs, 5 brand pills, 3 benefits, no horizontal overflow.
  - Explore: search, price range, sort, 15 filter chips, product grid, no overflow.
  - Product: gallery + info + quantity + add-to-cart, no overlap/clipping.

## Verification summary

- `npm run build` — passed (multiple times; final run after all changes).
- `vitest` focused suite — 17/17 passed:
  - `tests/ui.test.tsx` (7)
  - `tests/hero.test.tsx` (3)
  - `tests/footer.test.tsx` (1)
  - `tests/explore-filters.test.ts` (3)
  - `tests/product-gallery.test.tsx` (3)
- No production deployment, no production data changes.

## Known limitations

- Product imagery is the existing WooCommerce catalog. Some catalog images are flat illustrations or missing (e.g., one product has no image); per the task, WooCommerce products/data were not modified. The storefront now surfaces whatever the real catalog provides (with a graceful placeholder for missing images).
- During local visual QA, the dev server fetched production images through an SSH tunnel and a few image requests timed out; this is a local-network artifact. In production the images are served from the same origin and are unaffected.
- Color / frame-material / gender facets are not exposed as separate filters; the Explore page exposes brand, category (frame shape), price range, availability and sale filters, all backed by real Store API params.

## Next step

None — all planned phases are complete and committed. If resuming, start from the latest commit `43ae002` and the notes above.