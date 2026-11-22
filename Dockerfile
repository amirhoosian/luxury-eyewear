# syntax=docker/dockerfile:1

# ---------------------------------------------------------------------------
# ONYX SHOP — Next.js storefront image (production, standalone output)
#
# The storefront is a normal Next.js app; WordPress/WooCommerce are separate
# services. This image builds the app with `output: "standalone"` so the
# runtime stage only carries the files Next.js traces as required.
#
# Build context is the repository root. See docker-compose.yml.
# ---------------------------------------------------------------------------

# ---- deps: install dependencies against the lockfile ----------------------
FROM node:24-bookworm-slim AS deps
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
# Some networks resolve registry.npmjs.org to IPv6 first; containers then time
# out while npm downloads. Prefer IPv4 for reproducible builds in those networks.
ENV NODE_OPTIONS=--dns-result-order=ipv4first
COPY package.json package-lock.json ./
# Use npm ci for reproducible installs from the committed lockfile.
# Conservative fetch settings avoid connection resets on unstable egress while
# keeping lockfile integrity verification fully enabled.
RUN npm ci \
    --no-audit \
    --no-fund \
    --maxsockets=3 \
    --fetch-retries=5 \
    --fetch-retry-mintimeout=20000 \
    --fetch-retry-maxtimeout=120000

# ---- builder: compile the Next.js app -------------------------------------
FROM node:24-bookworm-slim AS builder
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
# Keep IPv4-first for any build-time fetch (fonts, telemetry, etc.).
ENV NODE_OPTIONS=--dns-result-order=ipv4first
# Build-time env is intentionally minimal. Runtime config (WORDPRESS_URL,
# BACKEND, etc.) is injected by Docker Compose at run time, never baked in.
ARG NEXT_PUBLIC_SITE_URL=http://localhost:3000
ENV NEXT_PUBLIC_SITE_URL=$NEXT_PUBLIC_SITE_URL
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

# ---- runner: minimal production image -------------------------------------
FROM node:24-bookworm-slim AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

# Run as an unprivileged user.
RUN groupadd --system --gid 1001 nodejs \
  && useradd --system --uid 1001 --gid nodejs nextjs

# Standalone server bundle + the static/public assets it does not copy itself.
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=builder --chown=nextjs:nodejs /app/public ./public

USER nextjs
EXPOSE 3000
CMD ["node", "server.js"]