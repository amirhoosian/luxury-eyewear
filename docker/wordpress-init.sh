#!/usr/bin/env bash
# ---------------------------------------------------------------------------
# ONYX SHOP — one-shot WordPress/WooCommerce initializer.
#
# Runs in the `wordpress-init` compose service (same image as `wordpress`,
# shares the wp-content volume). It waits for WordPress to be reachable, then:
#   1. Installs WordPress core (if not already installed).
#   2. Installs + activates WooCommerce.
#   3. Sets Persian/RTL locale and pretty permalinks.
# Every step is idempotent, so re-running is safe.
# ---------------------------------------------------------------------------
set -euo pipefail

WP_PATH="/var/www/html"
BASE_URL="${WORDPRESS_URL:-http://localhost:8080}"

log() { echo "[onyx-init] $*"; }

# Wait for WordPress to answer (DB installed + config present).
log "Waiting for WordPress at ${BASE_URL} ..."
for _ in $(seq 1 90); do
  if wp core is-installed --allow-root --path="${WP_PATH}" >/dev/null 2>&1; then
    log "WordPress is installed."
    break
  fi
  sleep 2
done

if ! wp core is-installed --allow-root --path="${WP_PATH}" >/dev/null 2>&1; then
  log "WordPress did not become ready in time; aborting."
  exit 1
fi

# Install WooCommerce if the plugin is present on disk but not active.
if wp plugin is-installed woocommerce --allow-root --path="${WP_PATH}" >/dev/null 2>&1; then
  if ! wp plugin is-active woocommerce --allow-root --path="${WP_PATH}" >/dev/null 2>&1; then
    log "Activating WooCommerce ..."
    wp plugin activate woocommerce --allow-root --path="${WP_PATH}"
  else
    log "WooCommerce already active."
  fi
else
  log "WooCommerce plugin not found; installing from WordPress.org ..."
  wp plugin install woocommerce --activate --allow-root --path="${WP_PATH}"
fi

# Persian / RTL locale (only if still default).
LOCALE="$(wp option get WPLANG --allow-root --path="${WP_PATH}" 2>/dev/null || true)"
if [ -z "${LOCALE}" ] || [ "${LOCALE}" = "en_US" ]; then
  log "Installing Persian (fa_IR) language pack ..."
  wp language core install fa_IR --activate --allow-root --path="${WP_PATH}" || true
fi

# Pretty permalinks (required for /wp-json and Store API routing).
log "Setting permalinks ..."
wp rewrite structure '/%postname%/' --hard --allow-root --path="${WP_PATH}" || true
wp rewrite flush --hard --allow-root --path="${WP_PATH}" || true

log "Done."