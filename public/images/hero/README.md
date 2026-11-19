# ONYX SHOP — hero campaign cutouts

These are temporary, original cutouts used by the homepage hero slider. They are
transparent WebP images (1200 × 744, approx. 1.61:1) with descriptive names.

| File | Collection use |
| --- | --- |
| `aviator-gold.webp` | Gold aviator |
| `wayfarer-noir.webp` | Black wayfarer |
| `cat-eye-tortoise.webp` | Tortoise cat-eye |
| `round-silver.webp` | Silver round |
| `oversized-champagne.webp` | Champagne oversized |
| `shield-noir.webp` | Black shield |

## Replacing an image

1. Drop the new transparent WebP/PNG into this folder.
2. Keep the same filename **or** update the `src` in `src/data/heroSlides.ts`.
3. Keep the same aspect ratio (1200 × 744) so the showroom composition stays balanced.
4. If the new asset has different intrinsic dimensions, update `width` / `height` in
   `src/data/heroSlides.ts` (or pass the new dimensions through the `visual()` helper).

The slider layout, placement and animation do not need to change.

## Regenerating the placeholders

The source SVGs live in `assets/hero-source/`. Run:

```bash
node scripts/generate-hero-assets.mjs
```

This rewrites the WebP files from the SVG sources. It is only for the temporary
placeholders; the owner's final campaign images should replace them directly.