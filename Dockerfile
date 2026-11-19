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
COPY package.json package-lock.json ./
# Use npm ci for reproducible installs from the committed lockfile.
RUN npm ci

# ---- builder: compile the Next.js app -------------------------------------
FROM node:24-bookworm-slim AS builder
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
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