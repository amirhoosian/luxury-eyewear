#!/usr/bin/env bash
# ---------------------------------------------------------------------------
# ONYX SHOP — Sunglasses-only catalog seed (idempotent).
#
# Creates the sunglass-style product categories and the initial demo brands in
# WooCommerce, using WP-CLI. Safe to re-run: existing terms are skipped.
#
# Categories are sunglasses STYLES only (no optical/prescription categories).
# Brands: Ray-Ban, Oakley, Gucci, Prada, Dior, Tom Ford.
#
# Run inside the wordpress container, e.g.:
#   docker compose exec wordpress bash /usr/local/bin/onyx-seed-catalog.sh
# (Not executed automatically here; see README / roadmap.)
# ---------------------------------------------------------------------------
set -euo pipefail

WP_PATH="/var/www/html"
WP="wp --allow-root --path=${WP_PATH}"

log() { echo "[onyx-seed] $*"; }

# Sunglass-style categories: slug|English name|Persian name
CATEGORIES=(
  "aviator|Aviator|عینک آفتابی خلبانی"
  "wayfarer|Wayfarer|عینک آفتابی ویفرر"
  "round|Round|عینک آفتابی گرد"
  "cat-eye|Cat Eye|عینک آفتابی گربه‌ای"
  "oversized|Oversized|عینک آفتابی اورسایز"
  "square|Square|عینک آفتابی مربع"
  "rectangle|Rectangle|عینک آفتابی مستطیل"
  "sport|Sport|عینک آفتابی ورزشی"
  "shield|Shield|عینک آفتابی شیلد"
)

BRANDS=("Ray-Ban" "Oakley" "Gucci" "Prada" "Dior" "Tom Ford")

ensure_term() {
  local taxonomy="$1" slug="$2" name="$3"
  if ${WP} term exists "${taxonomy}" "${slug}" >/dev/null 2>&1; then
    return 0
  fi
  ${WP} term create "${taxonomy}" "${name}" --slug="${slug}" >/dev/null
}

log "Seeding sunglasses categories..."
for entry in "${CATEGORIES[@]}"; do
  IFS='|' read -r slug name _fa <<< "$entry"
  ensure_term "product_cat" "$slug" "$name"
done

log "Seeding brands (product_brand)..."
for brand in "${BRANDS[@]}"; do
  slug="$(${WP} eval "echo sanitize_title('${brand}');" 2>/dev/null || echo "$brand" | tr '[:upper:] ' '[:lower:]-')"
  ensure_term "product_brand" "$slug" "$brand"
done

# Create global attributes used by sunglasses products, if missing.
log "Ensuring global attributes (frame_shape, frame_material, frame_color, lens_color, uv_protection, gender)..."
${WP} eval '
$attrs = [
  "frame_shape" => ["name" => "Frame Shape", "label" => "فرم فریم", "type" => "select"],
  "frame_material" => ["name" => "Frame Material", "label" => "جنس فریم", "type" => "select"],
  "frame_color" => ["name" => "Frame Color", "label" => "رنگ فریم", "type" => "select"],
  "lens_color" => ["name" => "Lens Color", "label" => "رنگ عدسی", "type" => "select"],
  "uv_protection" => ["name" => "UV Protection", "label" => "محافظت UV", "type" => "select"],
  "gender" => ["name" => "Gender", "label" => "جنسیت/سبک", "type" => "select"],
];
foreach ($attrs as $slug => $data) {
  $existing = wc_get_attribute_taxonomy_by_name($slug);
  if (!$existing) {
    $id = wc_create_attribute([
      "name" => $data["name"],
      "slug" => $slug,
      "type" => $data["type"],
      "order_by" => "menu_order",
      "has_archives" => false,
    ]);
    if (!is_wp_error($id)) {
      // Register the taxonomy so terms can be added.
      $taxonomy = wc_attribute_taxonomy_name($slug);
      register_taxonomy($taxonomy, "product", ["hierarchical" => false, "show_ui" => false, "query_var" => false]);
    }
  }
}
' --path="${WP_PATH}" >/dev/null 2>&1 || log "attribute creation skipped (WooCommerce may not be active yet)"

log "Catalog seed complete."