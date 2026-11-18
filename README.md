# ONYX SHOP

Headless eyewear storefront. **Next.js** (public storefront) + **WordPress/WooCommerce**
(CMS + commerce) + **MariaDB**, orchestrated with Docker Compose for local development.

> This project migrated from a Directus backend. See `docs/ONYX-SHOP/` for the
> discovery summary, architecture decision record, audit, and migration plan.

## Requirements

- Docker 24+ with the Compose plugin (`docker compose`).
- (Optional, for host-run dev) Node 24 + npm.

## Local startup

```bash
# 1. Create your local env file from the template (never commit .env).
cp .env.example .env
#    Edit .env: set strong DB passwords; add WooCommerce keys later if needed.

# 2. Build and start everything.
docker compose up -d --build
```

Services and URLs:

| Service    | URL                          | Notes                                  |
|------------|------------------------------|----------------------------------------|
| Storefront | http://localhost:3000        | Next.js (public store)                 |
| WordPress  | http://localhost:8080        | Headless CMS                           |
| wp-admin   | http://localhost:8080/wp-admin | Admin (products, orders, WooCommerce) |
| MariaDB    | internal only                | No host port exposed                   |

On first boot, the `wp-init` one-shot service installs WordPress, activates
WooCommerce, sets the Persian/RTL locale, and flushes permalinks. Follow the
WordPress setup wizard at `/wp-admin` to create the admin user.

## Stop / reset

```bash
docker compose down            # stop; keeps db + uploads volumes
docker compose down -v         # DESTRUCTIVE: also deletes the database & uploads
```

Prefer `docker compose down`. Avoid `-v` in normal workflows.

## Environment variables

See `.env.example`. All secrets are server-side only. Nothing sensitive is
exposed via `NEXT_PUBLIC_*` except the public site URL.

| Variable | Purpose |
|----------|---------|
| `BACKEND` | `directus` (default during migration) or `woocommerce` |
| `WORDPRESS_URL` | Public WordPress URL (browser + host fetches) |
| `WORDPRESS_URL_INTERNAL` | In-network URL for the Next container (`http://wordpress`) |
| `WC_CONSUMER_KEY` / `WC_CONSUMER_SECRET` | WooCommerce REST keys (server-side) |
| `DIRECTUS_URL` | Existing Directus backend (read-only during migration) |
| `NEXT_PUBLIC_SITE_URL` | Public storefront origin |

## Development (host, without Docker for Next)

```bash
npm ci
npm run dev      # http://localhost:3000 (expects WordPress on :8080)
```

## Scripts

```bash
npm run dev      # Next dev server
npm run build    # production build (standalone output)
npm run start    # run the production build
npm run lint     # ESLint
npm test         # Vitest
```

## Project layout

- `src/` — Next.js storefront (App Router).
- `docker-compose.yml` — MariaDB + WordPress + Next.js.
- `Dockerfile` — Next.js production image (standalone output).
- `Dockerfile.wordpress` — WordPress + WP-CLI image.
- `docker/wordpress-init.sh` — one-shot WP/WooCommerce initializer.
- `scripts/` — (planned) Directus → WooCommerce migration tooling.
- `docs/ONYX-SHOP/` — discovery, architecture, audit, migration, roadmap.

## Security notes

- WooCommerce consumer secrets stay server-side.
- Session cookies are httpOnly (see `src/lib/directus/session.ts`; WooCommerce
  equivalent will follow the same pattern).
- `.env` is git-ignored; only `.env.example` is tracked.