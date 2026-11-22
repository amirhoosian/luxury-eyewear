<?php
/**
 * Plugin Name: ONYX Shipping Meta
 * Description: Stores ONYX presentation/extension fields for WooCommerce
 *              shipping methods (description, ETA, free threshold, service
 *              areas, default) in a single WordPress option. WooCommerce
 *              remains the source of truth for title, cost, zone, enabled and
 *              method order.
 * Version: 1.0.0
 */

if (!defined('ABSPATH')) {
    exit;
}

add_action('rest_api_init', function () {
    register_rest_route('onyx/v1', '/shipping-meta', [
        'methods'  => ['GET', 'POST'],
        'permission_callback' => function ($request) {
            $provided = $request->get_header('X-Onyx-Admin-Key');
            return is_string($provided)
                && defined('ONYX_JWT_SECRET')
                && ONYX_JWT_SECRET
                && hash_equals(ONYX_JWT_SECRET, $provided);
        },
        'callback' => function ($request) {
            if ($request->get_method() === 'GET') {
                return rest_ensure_response([
                    'meta' => get_option('onyx_shipping_meta', []),
                ]);
            }

            $body = $request->get_json_params();
            $meta = isset($body['meta']) && is_array($body['meta']) ? $body['meta'] : [];
            $clean = [];

            foreach ($meta as $instance_id => $entry) {
                if (!is_array($entry)) {
                    continue;
                }
                $regions = [];
                if (isset($entry['regions']) && is_array($entry['regions'])) {
                    foreach ($entry['regions'] as $region) {
                        if (is_string($region) && trim($region) !== '') {
                            $regions[] = sanitize_text_field($region);
                        }
                    }
                }
                $clean[(string) $instance_id] = [
                    'description'            => isset($entry['description']) ? sanitize_textarea_field((string) $entry['description']) : '',
                    'estimated_days'         => isset($entry['estimated_days']) ? sanitize_text_field((string) $entry['estimated_days']) : '',
                    'free_shipping_threshold'=> isset($entry['free_shipping_threshold']) ? sanitize_text_field((string) $entry['free_shipping_threshold']) : '',
                    'regions'                => array_values(array_slice($regions, 0, 30)),
                    'is_default'             => !empty($entry['is_default']),
                ];
            }

            update_option('onyx_shipping_meta', $clean, false);
            return rest_ensure_response(['saved' => true]);
        },
    ]);
});