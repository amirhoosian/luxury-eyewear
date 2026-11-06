# ADMIN_BACKEND_REQUIREMENTS.md

Missing or restricted backend capabilities identified while building the admin
panel. The frontend implements everything the current contract supports; the items
below are the gaps, each with the exact missing operation. **No mock was built for
any of these.**

Repo reference: `luxury-eyewear-backend` (extension:
`extensions/endpoints/eyewear-commerce/index.js`; permissions:
`scripts/bootstrap-commerce.mjs`).

## 1. Manager product-image upload (permission gap)
- **Missing operation:** `directus_files` create permission for the
  `Eyewear Store Manager` policy limited to the `store-media` folder.
- Today the Manager policy can read files only in `payment-receipts`
  (`bootstrap-commerce.mjs` line ~530), so a Manager cannot upload product photos
  (`POST /files` returns 403 — verified live). The admin UI hides upload for
  Managers and shows an explanatory note.
- **Required change:** add a `directus_files` create rule with preset
  `folder = <store-media folder id>` to the Manager policy (same pattern the
  Customer policy uses for `payment-receipts`). Read rule on `store-media` as well.

## 2. Manager cannot read `directus_access` (Directus 11)
- **Impact:** the Manager's own admin role cannot be determined from `/access`
  (403 — verified live). The frontend works around it by reading the role **name**
  from `/users/me?fields=role.id,role.name` (server-side) and matching
  `Eyewear Store Manager`.
- **Recommended change:** grant the Manager policy read access to its own
  `directus_access` rows (filter: role/user = current) so role detection does not
  depend on a policy name string. Until then, renaming the policy would silently
  break Manager access to the panel — keep the name stable.

## 3. Analytics / statistics endpoint
- **Missing operation:** a staff analytics endpoint returning revenue, order
  counts by period, and best-sellers in one call.
- Today `/operations/summary` only covers status counters + awaiting-review count.
  The dashboard therefore fetches raw `orders`, `order_items`, `customer_profiles`
  rows and aggregates in the Route Handler — acceptable for small catalogs, but a
  dedicated endpoint (or cached aggregate) is preferable as volume grows.
- No frontend statistics are fabricated; sections without data show empty states.

## 4. Store settings consumption
- `store_settings` exists (Owner-only) and the admin panel writes
  `store_contact_email`, `store_contact_phone`, `store_address`,
  `store_support_hours`. **No storefront section reads these keys yet**, so they do
  not surface to customers.
- **Required change (storefront/backend):** expose chosen keys through the public
  catalog API (or a new public `settings` endpoint) and render them in the footer /
  contact page.

## 5. Refunds workflow UI needs decision endpoints
- `POST /refunds/:refundId/confirm-manual` and `/reject` already exist in the
  extension, and refund rows are readable by staff. The admin order page displays
  refunds read-only; creating/deciding refunds from the panel is intentionally not
  wired yet because there is no staff *list* endpoint for pending refunds (only
  per-order rows) and the money flow deserves a deliberate design.
- **Required change:** none strictly; optionally add `GET /refunds?status=requested`
  for a queue view, then the panel can add the decision buttons using the existing
  endpoints.

## 6. Localization (frontend-wide)
- The project has no i18n layer (no locale routes, no catalogs). The admin panel
  follows the existing Persian-RTL-only convention. If English is required, the
  work is project-wide (routing + message catalogs), not admin-specific.

## 7. Product attributes & variants UI (backend exists, UI follow-up)
- `product_attributes` and `product_variants` collections are fully CRUD-able by
  staff and the admin API routes for variants exist
  (`/api/admin/products/[id]/variants`, `/api/admin/variants/[id]`), but the
  product-form UI does not yet expose attribute/variant editors. Backend change:
  none.

## 8. Customer e-mail visibility for Managers
- Managers cannot read `directus_users`, so customer e-mails are hidden for them
  by design. If the owner wants Managers to see e-mails, add a read rule on
  `directus_users` (fields: `id, email, first_name, last_name`) to the Manager
  policy. Current behavior (hide) is the safe default.

## 9. Production bootstrap (operational, not code)
- Production auth is still blocked until `bootstrap-commerce.mjs` runs on prod
  (creates `Eyewear Customer` role etc. — `POST /register` currently returns 503),
  Owner is provisioned via `scripts/provision-owner.mjs`, `BANK_TRANSFER_*` env
  vars are set (card-to-card fails closed while `configured: false`), and product
  image files are moved into the `store-media` folder (they currently 403).

## 10. Release status
The panel is deployed to production (commit `8b95fb8`). Items 1–5 above remain
the live production gaps; the storefront is fully functional with manual
card-to-card payments once the production bootstrap and `BANK_TRANSFER_*` env
vars are completed (item 9).
