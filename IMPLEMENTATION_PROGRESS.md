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

## Visual redesign (reference-driven)

Reference: `/tmp/opencode/reference.png` (dark luxury layout: transparent overlay navbar, full-screen hero, 4-card newest-products row, AR try-on, brand wordmarks, editorial campaign, premium footer, bottom-right support launcher).

### Milestone 1 — Page order + hero polish — COMPLETE
- Commit: `2d5ec3c12599926f36033aec81e39088f69065c6`
- Homepage order now Hero → Newest products → Virtual try-on → Featured brands → Campaign.
- Removed the non-reference categories and benefits blocks.
- Added gold hero CTA (`مشاهده محصولات`) and `۰۱ / ۰۳` pagination.
- Brands render as a wordmark strip; section headings get gold dividers.
- Files: `src/app/page.tsx`, `src/components/home/HomeCatalog.tsx`, `HomeView.tsx`, `BrandStrip.tsx`, `src/components/hero/HeroVideoPlayer.tsx`, `src/app/visual-redesign.css`, `src/app/layout.tsx`, `tests/ui.test.tsx`.

### Milestone 2 — Product cards — COMPLETE
- Commit: `087efbbcdce3a29916dbd2fa69a07f65256458c4`
- Rounded dark cards, large image area, gold sale/new badges top-right, heart top-left, brand + model/SKU + price, circular cart add action.
- Files: `src/components/ProductCard.tsx`, `src/app/product-card.css`.

### Milestone 3 — Try-on + support launcher — COMPLETE
- Commit: `71a3f0b35e351ac95049a18eff8705b9a37a9d0c`
- Try-on section restyled as a split editorial block with an AR-style scan visual and a gold `شروع تست مجازی` CTA (existing notify form preserved).
- Floating support launcher moved to the bottom-right (reference position).
- Files: `src/components/TryOnTeaser.tsx`, `src/app/visual-redesign.css`.

### Visual QA
- Captured at 1440 / 768 / 390 against the real WooCommerce Store API (read-only SSH tunnel).
- 6 product cards and 5 brand wordmarks render at every breakpoint; `scrollWidth == innerWidth` (no horizontal overflow).
- Vision inspection: full-screen cinematic hero with gold CTA and transparent navbar; rounded premium product cards with images/brand/price/badges/cart; coherent section order; no clipping or broken images.
- Build passed; 17 focused tests passed.

## Next step

Visual redesign milestones are complete and committed. Remaining differences vs. the reference: the hero uses the existing admin-managed video (not a 3-slide photo carousel), the campaign section is the existing campaign slider (not a single wide banner), the footer keeps the existing structure, and product imagery is the existing WooCommerce catalog. No deployment was performed.

## Fidelity correction

- Commit: `7729c74` (on `feat/premium-storefront`, after the docs commit `d1f4400`).
- Changes:
  - Hero now has a single gold pill CTA (`مشاهده محصولات`), matching the reference's single-CTA hero.
  - Homepage newest-products block shows exactly 4 products (one complete desktop row).
  - Overlay navbar gradient reduced (0.72/0.32 → 0.42/0.14) so the hero reads through, closer to the reference's transparent navbar.
- Verification: `npm run build` passed; focused Vitest 11/11 passed.
- Remaining differences (honest):
  - Hero background is the existing admin-managed video/poster (product shot), not the reference's lifestyle model photo. Replacing it requires a new campaign asset and was out of scope.
  - Product imagery is the existing WooCommerce catalog (some flat/missing images), not reflective lifestyle product shots.
  - Brand strip uses text wordmarks, not official logo files.
  - Campaign section is the existing campaign slider, not a single wide "THE ART OF VISION" banner.
  - Footer keeps the existing ONYX structure (no social icon row / three-column reference layout).
  - Try-on uses a stylized AR scan visual, not a real-person photo.
- No deployment was performed.
## Full storefront redesign — IN PROGRESS

This is a multi-session redesign. Do not treat the current state as complete.

### Milestone A — Sunglasses-only brand audit — COMPLETE
- Commit: `8b7ea20` (`feat(brand): remove optical/prescription language from storefront`)
- Removed the optical/prescription campaign slide and catalog copy; ONYX SHOP now presents sunglasses only.
- Files: `src/data/heroSlides.ts`, `src/components/catalog/ProductCatalogView.tsx`.
- Verification: `npm run build` passed.

### Remaining redesign milestones (not started)
1. Shared shell / header / navigation / mobile nav / search / announcement bar.
2. Full homepage art direction (hero, 4-card new collection, editorial try-on, brand logos, wide campaign banner, footer).
3. Explore / product listing visual system.
4. Product detail visual system (gallery, info, specs, related).
5. Cart + checkout visual system.
6. Auth / account / shared UI (buttons, inputs, badges, states).
7. Responsive QA at 1440 / 768 / 390 with real screenshots.

### Notes
- No deployment. Production remains at `7729c74` (the last deployed commit).
- The current branch is `feat/premium-storefront`; the last commit is `8b7ea20`.

### Milestone B — Consolidated luxury design system — COMPLETE
- Commit: `18c8ddd` (`feat(design): consolidated luxury storefront design system`)
- Added `src/app/luxury.css` (loaded last) and imported it in `src/app/layout.tsx`.
- Unified: overlay header/nav, pill buttons (gold/light/outline), gold section dividers, rounded premium product cards, catalog chips/pagination, product detail, cart, checkout/auth panels, footer, and responsive tweaks.
- Verification: `npm run build` passed; homepage captured at 1440 and 390 with 4 real product cards and no overflow/clipping (vision-confirmed). Explore/product/cart/checkout/login screenshots were captured at 1440 but the product feed was temporarily down during that capture; they should be re-captured with the tunnel up.
- Remaining: per-page visual QA at 768, re-capture explore/product/cart/checkout/login, and further art direction (hero lifestyle photo, brand logos, wide campaign banner, footer restructure).

### Milestone C — Wide editorial campaign banner + mobile hero crop — COMPLETE
- Commit: `0e5ab87` (`feat(home): wide editorial campaign banner + mobile hero crop`)
- Replaced the generic campaign slider on the homepage with a wide editorial "THE ART OF VISION" banner using real campaign imagery and a gold CTA.
- Adjusted the hero video crop on mobile so the frame stays fully visible.
- Files: `src/app/page.tsx`, `src/components/home/EditorialBanner.tsx`, `src/app/luxury.css`.
- Verification: `npm run build` passed; 17 focused tests passed; homepage captured at 1440/768/390 and vision-confirmed (hero, 4 cards, try-on, brands, editorial banner, footer).
- Remaining limitations: hero still uses the admin-managed video/poster (not a lifestyle model photo); product imagery is the existing WooCommerce catalog; brand strip uses text wordmarks; footer keeps the existing structure; checkout shows the empty-cart state when the cart is empty (expected).

### Milestone D — Two-card editorial campaign + reference section order — COMPLETE
- Commit: `44433bb` (`feat(home): two-card editorial campaign + reference section order`)
- Replaced the single campaign banner with two side-by-side editorial cards (stacking on mobile).
- Reordered the homepage to Hero → Newest products → Featured brands → Virtual try-on → Campaign → Footer.
- Pinned `turbopack.root` to the repo so builds resolve `node_modules` correctly.
- Files: `src/components/home/EditorialBanner.tsx`, `src/app/luxury.css`, `src/app/page.tsx`, `next.config.ts`.
- Verification: `npm run build` passed; 11 focused tests passed; homepage captured at 1440/768/390 with 4 product cards, 2 campaign cards, 5 brand wordmarks, and no horizontal overflow (vision-confirmed).
- Remaining limitations: hero still uses the admin-managed video/poster (not a lifestyle model photo); product imagery is the existing WooCommerce catalog; brand strip uses text wordmarks; footer keeps the existing structure; checkout shows the empty-cart state when empty.

### Milestone E — Mobile-first lifestyle campaign hero — COMPLETE
- Commit: `d1576a82784105731a0e20694dc769e64b60e902` (`feat(hero): mobile-first lifestyle campaign hero`)
- Replaced the default product-film hero with an image-first campaign hero using the approved `cand-7.jpg` photograph.
- Assets (served locally, not hotlinked):
  - `public/images/hero/onyx-campaign-hero.jpg` — 2560×1440 desktop 16:9 crop.
  - `public/images/hero/onyx-campaign-hero-mobile.jpg` — 900×1463 portrait crop for phones.
- Source/licence: “Statement Piece Glasses” by Pete Bellis (`petebellis`), mirrored on Wikimedia Commons from Unsplash; **CC0 1.0 Public Domain Dedication**, verified through the Commons `extmetadata` API. Commercial use allowed; attribution not required. The sunglasses were not altered; the crops were darkened/desaturated for the ONYX palette.
- Mobile-first composition:
  - Deliberate portrait crop (`<source media="(max-width: 480px)">`) with `object-position: center top` and a top inset so the face/head clear the overlay navbar.
  - Copy bottom-anchored; a multi-stop gradient fades the lower face to black before the headline so the text never sits on a visible face or sunglasses.
  - 50px-high gold CTA (full-width up to 300px on phones), safe-area-aware pagination, no horizontal overflow.
- Desktop/tablet: full-bleed 16:9 crop, subject left, RTL copy right/centre, champagne CTA, `01 / 03` pagination retained.
- Admin compatibility:
  - The bundled default is now image-first (`isVisible: false`), while the brand film remains available.
  - Custom admin video/poster settings still override the default; enabling the hero without a custom video falls back to the bundled film.
  - `BrandVideoSettings` default poster updated to the new campaign image; reset still restores the bundled default.
  - Video error falls back to the campaign image; image error falls back to the dark hero background.
- Files: `src/components/hero/HeroVideoPlayer.tsx`, `src/data/heroCampaign.ts`, `src/data/content.ts`, `src/lib/brand-video.ts`, `src/components/admin/BrandVideoSettings.tsx`, `src/app/hero-lifestyle.css`, `src/app/layout.tsx`, `public/images/hero/*`, `public/images/hero/README.md`.
- Verification: `npm run build` passed; `npx vitest run tests/hero.test.tsx` passed (3/3); screenshots captured at 320×720, 360×800, 390×844, 430×932, 768×1024, 1024×768, 1440×900, 1920×1080; no horizontal overflow; vision QA signed off (`SHIP`).
- Screenshot location: `/tmp/opencode/shots/hero/` (local QA artifacts, not committed).
- Known limitation: the approved source photograph is a tight close-up whose top-of-head is already at the frame edge; the hero keeps the intentional close-up framing rather than substituting a different image. No other hero defects remain.
- No deployment; production remains untouched.
