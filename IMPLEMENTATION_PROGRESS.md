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
- Files: `src/components/home/HomeCatalog.tsx`, `src/components/home/HomeView.tsx`, `src/app/home-extras.css`, `src/app/layout.tsx`, `src/app/explore/page.tsx`.
- Verification: build passed; UI/hero/footer tests 11/11.

### Phase 2 — Premium product card — COMPLETE
- Commit: `8c337b30a827201a971340ed7e4b4caf20fe2cad`
- Sale/new badges, brand + SKU meta, sale price with struck-through original, quick-add success state, out-of-stock handling.
- Product type + Woo/Directus mappers expose `sku` and `isNew` (45-day window).
- Files: `src/types/index.ts`, `src/lib/woocommerce/mappers.ts`, `src/lib/directus/mappers.ts`, `src/lib/directus/types.ts`, `src/services/catalog.ts`, `src/components/ProductCard.tsx`, `src/app/product-card.css`, `src/app/layout.tsx`.
- Verification: build passed; UI/hero/footer tests 11/11.

### Phase 3 — Explore filters/sorting/search
- Not started.

### Phase 4 — Product gallery + hover zoom + lightbox
- Not started.

### Phase 5 — Cart / shopping flow polish
- Not started.

### Phase 6 — Responsive polish + production build
- Not started.

## Next step

Start Phase 3: extend the catalog filters (brand, category, price range, availability, sale) and sorting (newest, price asc/desc, popularity, featured), wire them to the WooCommerce Store API, and build the Explore filter UI with URL state and active chips; then build and commit.