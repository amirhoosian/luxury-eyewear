# ONYX SHOP — hero campaign art

## Homepage hero photograph

| File | Use | Size |
| --- | --- | --- |
| `onyx-campaign-hero.jpg` | Desktop / tablet landscape hero | 2560 × 1440 (16:9) |
| `onyx-campaign-hero-mobile.jpg` | Phone / tablet portrait hero | 900 × 1463 |

Both files are crops of the same approved photograph:

- **Source:** “Statement Piece Glasses” by Pete Bellis (`petebellis`), mirrored
  on Wikimedia Commons from Unsplash.
- **Commons file:** <https://commons.wikimedia.org/wiki/File:Statement_Piece_Glasses_(Unsplash).jpg>
- **Licence:** CC0 1.0 Public Domain Dedication (verified via the Commons
  `extmetadata` API). Commercial use is allowed; attribution is not required.
- **Local treatment:** cropped to 16:9 and a taller portrait, then darkened /
  desaturated to match the ONYX black-and-champagne art direction. The
  sunglasses themselves were not altered.

The image is served locally from `public/images/hero/`; nothing is hotlinked at
runtime. Admin-managed brand-video settings can still replace the poster/video.

## Hero product cutouts

These are the final premium hero cutouts used by the homepage slider. They are
transparent WebP images (1200 × 744, approx. 1.61:1) with descriptive names.

| File | Frame |
| --- | --- |
| `aviator-gold.webp` | Gold aviator, brown gradient lens |
| `wayfarer-noir.webp` | Black wayfarer, dark lens |
| `round-blue.webp` | Round metal frame, blue gradient lens |
| `cat-eye-rose.webp` | Black cat-eye, rose gradient lens |
| `black-iso.webp` | Black angular frame, smoke-green lens |
| `tortoise-amber.webp` | Tortoise frame, amber lens |

## Source and licence

The source photography is from [Pexels](https://www.pexels.com/license/) and is
used under the free Pexels licence (commercial use allowed, attribution not
required). The images were downloaded, background-removed, and normalised to a
transparent 1200 × 744 canvas locally. Nothing is hotlinked at runtime; the
optimised assets are served from `public/images/hero/`.

Source photo IDs:

- `aviator-gold` — Pexels 38321615
- `wayfarer-noir` — Pexels 8360292
- `round-blue` — Pexels 38321611
- `cat-eye-rose` — Pexels 40474279
- `black-iso` — Pexels 40474284
- `tortoise-amber` — Pexels 13430498

## Replacing an image

1. Drop the new transparent WebP/PNG into this folder.
2. Keep the same filename **or** update the `src` in `src/data/heroSlides.ts`.
3. Keep the same aspect ratio (1200 × 744) so the showroom composition stays balanced.
4. If the new asset has different intrinsic dimensions, update `width` / `height` in
   `src/data/heroSlides.ts` (or pass the new dimensions through the `visual()` helper).

The slider layout, placement and animation do not need to change.

## Note on `scripts/generate-hero-assets.mjs`

That script is a **legacy** placeholder generator. It predates the final campaign
photography and will overwrite these assets with old vector placeholders if run.
It is kept only for history; do not run it against the current tree.