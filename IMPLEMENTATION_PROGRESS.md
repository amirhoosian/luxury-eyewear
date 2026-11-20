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
- Added a real-brands strip and a benefits strip to the homepage.
- Renamed the product block to latest arrivals with an `/explore` link.
- Added `/explore` page (reuses `CatalogData`; full filters land in Phase 3).
- Files: `src/components/home/HomeCatalog.tsx`, `src/components/home/HomeView.tsx`, `src/app/home-extras.css`, `src/app/layout.tsx`, `src/app/explore/page.tsx`.
- Verification: `npm run build` passed; `vitest` UI/hero/footer 11/11 passed.

### Phase 2 — Premium product card
- Not started.

### Phase 3 — Explore filters/sorting/search
- Not started.

### Phase 4 — Product gallery + hover zoom + lightbox
- Not started.

### Phase 5 — Cart / shopping flow polish
- Not started.

### Phase 6 — Responsive polish + production build
- Not started.

## Next step

Start Phase 2: upgrade `ProductCard` with sale/new badges, brand/SKU, sale pricing, quick-add feedback, and responsive polish; then build and commit.