# ONYX SHOP — Backend Migration Plan (Directus → WooCommerce)

Status: Proposed — awaiting approval. Directus will NOT be touched until validation.
Date: 2026-11-17

## 1. Principles

- Directus is **read-only** during migration. Never modified, never deleted.
- All work is local. No production data touched.
- Rollback = flip `BACKEND=directus`.

## 2. Data model mapping

| Directus | WooCommerce | Notes |
|----------|-------------|-------|
| `products` | `product` (simple/variable) | `status` published→publish, draft→draft, archived→private |
| `products.slug` | `slug` | preserved verbatim |
| `products.name_fa` / `name_en` | `name` / `short_description`? | fa name → `name`; en → attribute/meta |
| `products.description_fa` | `description` | |
| `products.price` / `sale_price` | `regular_price` / `sale_price` | decimal strings pass through |
| `products.sku` | `sku` | |
| `products.stock_quantity` / `availability` | `stock_quantity` / `stock_status` | in_stock→instock |
| `product_images` | product `images[]` + gallery | file ID → WP media URL |
| `product_variants` | `variations[]` | price/sale/stock/SKU/image per variant |
| variant `attributes.color` | global `pa_color` attribute term | swatch color hex preserved |
| `categories` | `product_cat` | slug preserved |
| `brands` | `product_brand` (native) | slug preserved |
| `products.frame_* / lens_* / target_audience` | product attributes/meta | rendered in specs list |
| `products.is_featured` | `featured` | |
| `discounts` | `shop_coupon` | type/value/limits/dates |
| `shipping_methods` | WooCommerce shipping zones/methods | code/name/cost |
| `orders`, `order_items` | WooCommerce orders | **not migrated in v1** (historical orders stay in Directus) |
| `customer_profiles` / users | WP users (`customer` role) | migrate on demand or re-register |
| `reviews` | deferred | not in v1 |
| `store_settings` | WooCommerce/WP settings | brand/contact |

## 3. Migration steps (scripted)

1. **Bootstrap WordPress locally** (Docker): WP + WooCommerce + native brands + store setup
   (currency, RTL/Persian locale, permalinks).
2. **Media import**: download Directus assets (read-only, via existing server path) → import
   into WP Media Library → collect attachment URLs.
3. **Taxonomy import**: categories then brands (preserve slugs).
4. **Attributes**: create global `Color` (with hex swatches) + spec attributes.
5. **Products**: create simple/variable products; attach images, attributes, prices, stock.
6. **Variations**: create per-color variations with price/sale/stock/SKU/image.
7. **Coupons & shipping**: create from Directus `discounts` / `shipping_methods`.
8. **Verify**: counts, sample spot-checks, URL/slug parity, image parity.
9. **Storefront switch**: `BACKEND=woocommerce`, run full flow test.

Script location: `scripts/migrate-directus-to-woocommerce.mjs` (Node, server-side only).

## 4. Field-level validation

- Product count: Directus published count == Woo published count.
- Slug set equality for products/categories/brands.
- Price/stock equality on a sampled + full pass.
- Image count per product matches.
- Variation count matches.

## 5. Rollback

- Migration is additive into a local Woo DB.
- `BACKEND=directus` instantly restores old behavior.
- Directus untouched → zero-risk.

## 6. Deferred (not in v1)

Historical orders, customer password migration (users re-register or admin invites),
reviews, refunds, payment records.

## 7. Safety

- Only local DB. No prod DB, no DNS, no VPS.
- Directus credentials used read-only.
- Migration script is idempotent (re-runnable against a fresh local Woo DB).