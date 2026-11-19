<?php
/**
 * Plugin Name: ONYX Admin Features
 * Description: Customer support inbox, global announcements, and Telegram
 *              integration settings for the ONYX SHOP headless storefront.
 * Version: 1.0.0
 * Requires PHP: 8.0
 *
 * All data is persisted in WordPress (CPTs + options). Admin endpoints require
 * the `manage_options` capability (the ONYX owner / SUPER_ADMIN). The Telegram
 * bot token is stored server-side in a WordPress option and is never returned
 * by any REST response.
 */

if (!defined('ABSPATH')) {
    exit;
}

/* -------------------------------------------------------------------------- */
/* Custom post types                                                          */
/* -------------------------------------------------------------------------- */

add_action('init', function () {
    register_post_type('onyx_message', [
        'labels' => [
            'name' => 'ONYX Messages',
            'singular_name' => 'ONYX Message',
        ],
        'public' => false,
        'publicly_queryable' => false,
        'show_ui' => false,
        'show_in_rest' => false,
        'supports' => ['title'],
        'capabilities' => ['create_posts' => 'do_not_allow'],
        'map_meta_cap' => true,
    ]);

    register_post_type('onyx_announcement', [
        'labels' => [
            'name' => 'ONYX Announcements',
            'singular_name' => 'ONYX Announcement',
        ],
        'public' => false,
        'publicly_queryable' => false,
        'show_ui' => false,
        'show_in_rest' => false,
        'supports' => ['title'],
        'capabilities' => ['create_posts' => 'do_not_allow'],
        'map_meta_cap' => true,
    ]);
});

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

function onyx_feature_require_admin() {
    if (!current_user_can('manage_options')) {
        return new WP_Error('onyx_forbidden', 'دسترسی به این بخش مجاز نیست.', ['status' => 403]);
    }
    return true;
}

/* --------------------------- Brand video settings -------------------------- */

function onyx_feature_brand_video_defaults() {
    return [
        'enabled' => true,
        'title' => 'فرم، پیش از هر چیز',
        'description' => 'روایتی کوتاه از نگاه ONYX به فرم، نور و جزئیات.',
        'video_url' => '',
        'poster_url' => '',
        'updated_at' => null,
    ];
}

function onyx_feature_brand_video_config() {
    $saved = get_option('onyx_brand_video', []);
    if (!is_array($saved)) {
        $saved = [];
    }
    $config = array_merge(onyx_feature_brand_video_defaults(), $saved);
    return [
        'enabled' => (bool) $config['enabled'],
        'title' => (string) $config['title'],
        'description' => (string) $config['description'],
        'video_url' => (string) $config['video_url'],
        'poster_url' => (string) $config['poster_url'],
        'updated_at' => $config['updated_at'] ? (string) $config['updated_at'] : null,
        'is_default' => empty($saved['video_url']) && empty($saved['poster_url']),
    ];
}

function onyx_feature_safe_url($value) {
    $value = trim((string) $value);
    if ($value === '') {
        return '';
    }
    $url = esc_url_raw($value);
    if (!filter_var($url, FILTER_VALIDATE_URL)) {
        return null;
    }
    $scheme = strtolower((string) parse_url($url, PHP_URL_SCHEME));
    if (!in_array($scheme, ['http', 'https'], true)) {
        return null;
    }
    return $url;
}

function onyx_feature_msg($post) {
    $assignee = (int) get_post_meta($post->ID, 'onyx_assignee', true);
    $replies = get_post_meta($post->ID, 'onyx_replies', true);
    return [
        'id' => (string) $post->ID,
        'subject' => get_post_meta($post->ID, 'onyx_subject', true) ?: $post->post_title,
        'name' => get_post_meta($post->ID, 'onyx_name', true),
        'email' => get_post_meta($post->ID, 'onyx_email', true),
        'phone' => get_post_meta($post->ID, 'onyx_phone', true),
        'body' => get_post_meta($post->ID, 'onyx_body', true),
        'status' => get_post_meta($post->ID, 'onyx_status', true) ?: 'new',
        'assignee' => $assignee ? (string) $assignee : null,
        'assignee_name' => $assignee ? get_the_author_meta('display_name', $assignee) : null,
        'read' => (bool) get_post_meta($post->ID, 'onyx_read', true),
        'replies' => array_values(is_array($replies) ? $replies : []),
        'date_created' => get_the_date('c', $post),
        'updated_at' => get_post_modified_time('c', true, $post),
    ];
}

function onyx_feature_announcement_status($post) {
    if (!get_post_meta($post->ID, 'onyx_published', true)) {
        return 'draft';
    }
    $now = current_time('timestamp');
    $starts = get_post_meta($post->ID, 'onyx_starts_at', true);
    $ends = get_post_meta($post->ID, 'onyx_ends_at', true);
    if ($starts && strtotime($starts) > $now) {
        return 'scheduled';
    }
    if ($ends && strtotime($ends) < $now) {
        return 'expired';
    }
    return 'published';
}

function onyx_feature_announcement($post) {
    $style = get_post_meta($post->ID, 'onyx_style', true);
    if (!in_array($style, ['default', 'urgent', 'promo'], true)) {
        $style = 'default';
    }
    return [
        'id' => (string) $post->ID,
        'title' => get_post_meta($post->ID, 'onyx_title', true) ?: $post->post_title,
        'message' => get_post_meta($post->ID, 'onyx_message', true),
        'image' => get_post_meta($post->ID, 'onyx_image', true) ?: null,
        'link' => get_post_meta($post->ID, 'onyx_link', true) ?: null,
        'link_text' => get_post_meta($post->ID, 'onyx_link_text', true) ?: null,
        'priority' => (int) get_post_meta($post->ID, 'onyx_priority', true),
        'style' => $style,
        'published' => (bool) get_post_meta($post->ID, 'onyx_published', true),
        'status' => onyx_feature_announcement_status($post),
        'starts_at' => get_post_meta($post->ID, 'onyx_starts_at', true) ?: null,
        'ends_at' => get_post_meta($post->ID, 'onyx_ends_at', true) ?: null,
        'date_created' => get_the_date('c', $post),
        'updated_at' => get_post_modified_time('c', true, $post),
    ];
}

function onyx_feature_assignees() {
    $users = get_users([
        'role' => 'administrator',
        'fields' => ['ID', 'display_name', 'user_email'],
    ]);
    return array_map(fn ($u) => [
        'id' => (string) $u->ID,
        'name' => $u->display_name,
        'email' => $u->user_email,
    ], $users);
}

/* -------------------------------------------------------------------------- */
/* REST routes                                                                */
/* -------------------------------------------------------------------------- */

add_action('rest_api_init', function () {
    $ns = 'onyx/v1';

    // ---- Messages ---------------------------------------------------------
    register_rest_route($ns, '/messages', [
        'methods' => 'GET',
        'permission_callback' => 'onyx_feature_require_admin',
        'callback' => function (WP_REST_Request $request) {
            $status = sanitize_text_field((string) $request->get_param('status'));
            $search = sanitize_text_field((string) $request->get_param('search'));
            $page = max(1, (int) $request->get_param('page'));
            $per_page = min(50, max(1, (int) $request->get_param('per_page')));

            $args = [
                'post_type' => 'onyx_message',
                'post_status' => 'publish',
                'posts_per_page' => $per_page,
                'paged' => $page,
                'orderby' => 'date',
                'order' => 'DESC',
            ];
            if ($search !== '') {
                $args['s'] = $search;
            }
            if (in_array($status, ['new', 'open', 'waiting', 'resolved'], true)) {
                $args['meta_query'] = [[
                    'key' => 'onyx_status',
                    'value' => $status,
                    'compare' => '=',
                ]];
            }

            $query = new WP_Query($args);
            $messages = array_map('onyx_feature_msg', $query->posts);
            return new WP_REST_Response([
                'messages' => $messages,
                'total' => (int) $query->found_posts,
                'page' => $page,
                'per_page' => $per_page,
                'total_pages' => (int) $query->max_num_pages,
                'assignees' => onyx_feature_assignees(),
                'unanswered' => (int) (new WP_Query([
                    'post_type' => 'onyx_message',
                    'post_status' => 'publish',
                    'posts_per_page' => 1,
                    'fields' => 'ids',
                    'meta_query' => [[
                        'key' => 'onyx_status',
                        'value' => 'new',
                        'compare' => '=',
                    ]],
                ]))->found_posts,
            ], 200);
        },
    ]);

    register_rest_route($ns, '/messages', [
        'methods' => 'POST',
        'permission_callback' => '__return_true',
        'callback' => function (WP_REST_Request $request) {
            $ip = isset($_SERVER['REMOTE_ADDR']) ? $_SERVER['REMOTE_ADDR'] : 'unknown';
            $bucket = 'onyx_msg_' . md5($ip);
            $count = (int) get_transient($bucket);
            if ($count >= 5) {
                return new WP_REST_Response(['message' => 'تلاش‌های زیاد؛ کمی بعد دوباره تلاش کنید.'], 429);
            }
            set_transient($bucket, $count + 1, 10 * MINUTE_IN_SECONDS);

            $name = sanitize_text_field((string) $request->get_param('name'));
            $email = sanitize_email((string) $request->get_param('email'));
            $phone = sanitize_text_field((string) $request->get_param('phone'));
            $subject = sanitize_text_field((string) $request->get_param('subject'));
            $body = sanitize_textarea_field((string) $request->get_param('body'));

            if (!$name || !is_email($email) || !$subject || !$body) {
                return new WP_REST_Response(['message' => 'اطلاعات پیام کامل نیست.'], 400);
            }

            $id = wp_insert_post([
                'post_type' => 'onyx_message',
                'post_status' => 'publish',
                'post_title' => $subject,
                'post_content' => $body,
                'meta_input' => [
                    'onyx_name' => $name,
                    'onyx_email' => $email,
                    'onyx_phone' => $phone,
                    'onyx_subject' => $subject,
                    'onyx_body' => $body,
                    'onyx_status' => 'new',
                    'onyx_read' => '0',
                    'onyx_assignee' => '0',
                    'onyx_replies' => [],
                ],
            ], true);

            if (is_wp_error($id)) {
                return new WP_REST_Response(['message' => 'ثبت پیام ناموفق بود.'], 500);
            }
            return new WP_REST_Response(['ok' => true, 'id' => (string) $id], 201);
        },
    ]);

    register_rest_route($ns, '/messages/(?P<id>\d+)', [
        'methods' => 'GET',
        'permission_callback' => 'onyx_feature_require_admin',
        'callback' => function (WP_REST_Request $request) {
            $post = get_post((int) $request['id']);
            if (!$post || $post->post_type !== 'onyx_message') {
                return new WP_REST_Response(['message' => 'پیام یافت نشد.'], 404);
            }
            // Mark as read on open.
            update_post_meta($post->ID, 'onyx_read', '1');
            return new WP_REST_Response(onyx_feature_msg($post), 200);
        },
    ]);

    register_rest_route($ns, '/messages/(?P<id>\d+)', [
        'methods' => 'PATCH',
        'permission_callback' => 'onyx_feature_require_admin',
        'callback' => function (WP_REST_Request $request) {
            $post = get_post((int) $request['id']);
            if (!$post || $post->post_type !== 'onyx_message') {
                return new WP_REST_Response(['message' => 'پیام یافت نشد.'], 404);
            }
            $status = sanitize_text_field((string) $request->get_param('status'));
            if (in_array($status, ['new', 'open', 'waiting', 'resolved'], true)) {
                update_post_meta($post->ID, 'onyx_status', $status);
            }
            if ($request->get_param('assignee') !== null) {
                $assignee = (int) $request->get_param('assignee');
                update_post_meta($post->ID, 'onyx_assignee', $assignee > 0 ? $assignee : 0);
            }
            if ($request->get_param('read') !== null) {
                update_post_meta($post->ID, 'onyx_read', $request->get_param('read') ? '1' : '0');
            }
            return new WP_REST_Response(onyx_feature_msg(get_post($post->ID)), 200);
        },
    ]);

    register_rest_route($ns, '/messages/(?P<id>\d+)/reply', [
        'methods' => 'POST',
        'permission_callback' => 'onyx_feature_require_admin',
        'callback' => function (WP_REST_Request $request) {
            $post = get_post((int) $request['id']);
            if (!$post || $post->post_type !== 'onyx_message') {
                return new WP_REST_Response(['message' => 'پیام یافت نشد.'], 404);
            }
            $body = sanitize_textarea_field((string) $request->get_param('body'));
            if (!$body) {
                return new WP_REST_Response(['message' => 'متن پاسخ خالی است.'], 400);
            }
            $replies = get_post_meta($post->ID, 'onyx_replies', true);
            if (!is_array($replies)) {
                $replies = [];
            }
            $replies[] = [
                'id' => wp_generate_uuid4(),
                'author' => wp_get_current_user()->display_name ?: 'مدیر',
                'body' => $body,
                'date' => current_time('c'),
            ];
            update_post_meta($post->ID, 'onyx_replies', $replies);
            update_post_meta($post->ID, 'onyx_status', 'open');
            update_post_meta($post->ID, 'onyx_read', '1');
            return new WP_REST_Response(onyx_feature_msg(get_post($post->ID)), 201);
        },
    ]);

    // ---- Announcements ----------------------------------------------------
    register_rest_route($ns, '/announcements', [
        'methods' => 'GET',
        'permission_callback' => '__return_true',
        'callback' => function () {
            $now = current_time('timestamp');
            $posts = get_posts([
                'post_type' => 'onyx_announcement',
                'post_status' => 'publish',
                'posts_per_page' => 100,
                'orderby' => 'date',
                'order' => 'DESC',
            ]);
            $items = [];
            foreach ($posts as $post) {
                if (!get_post_meta($post->ID, 'onyx_published', true)) {
                    continue;
                }
                $starts = get_post_meta($post->ID, 'onyx_starts_at', true);
                $ends = get_post_meta($post->ID, 'onyx_ends_at', true);
                if ($starts && strtotime($starts) > $now) {
                    continue;
                }
                if ($ends && strtotime($ends) < $now) {
                    continue;
                }
                $items[] = onyx_feature_announcement($post);
            }
            // Highest priority first, then newest.
            usort($items, function ($a, $b) {
                if ($b['priority'] !== $a['priority']) {
                    return $b['priority'] - $a['priority'];
                }
                return strcmp($b['date_created'], $a['date_created']);
            });
            return new WP_REST_Response(['announcements' => $items], 200);
        },
    ]);

    register_rest_route($ns, '/announcements/all', [
        'methods' => 'GET',
        'permission_callback' => 'onyx_feature_require_admin',
        'callback' => function () {
            $posts = get_posts([
                'post_type' => 'onyx_announcement',
                'post_status' => 'publish',
                'posts_per_page' => 100,
                'orderby' => 'date',
                'order' => 'DESC',
            ]);
            return new WP_REST_Response([
                'announcements' => array_map('onyx_feature_announcement', $posts),
            ], 200);
        },
    ]);

    register_rest_route($ns, '/announcements', [
        'methods' => 'POST',
        'permission_callback' => 'onyx_feature_require_admin',
        'callback' => function (WP_REST_Request $request) {
            $title = sanitize_text_field((string) $request->get_param('title'));
            $message = sanitize_textarea_field((string) $request->get_param('message'));
            if (!$title || !$message) {
                return new WP_REST_Response(['message' => 'عنوان و متن الزامی است.'], 400);
            }
            $id = wp_insert_post([
                'post_type' => 'onyx_announcement',
                'post_status' => 'publish',
                'post_title' => $title,
                'post_content' => $message,
                'meta_input' => [
                    'onyx_title' => $title,
                    'onyx_message' => $message,
                    'onyx_image' => esc_url_raw((string) $request->get_param('image')),
                    'onyx_link' => esc_url_raw((string) $request->get_param('link')),
                    'onyx_link_text' => sanitize_text_field((string) $request->get_param('link_text')),
                    'onyx_priority' => (string) max(0, min(100, (int) $request->get_param('priority'))),
                    'onyx_style' => in_array($request->get_param('style'), ['default', 'urgent', 'promo'], true) ? $request->get_param('style') : 'default',
                    'onyx_published' => $request->get_param('published') ? '1' : '0',
                    'onyx_starts_at' => sanitize_text_field((string) $request->get_param('starts_at')),
                    'onyx_ends_at' => sanitize_text_field((string) $request->get_param('ends_at')),
                ],
            ], true);
            if (is_wp_error($id)) {
                return new WP_REST_Response(['message' => 'ثبت اعلان ناموفق بود.'], 500);
            }
            return new WP_REST_Response(onyx_feature_announcement(get_post($id)), 201);
        },
    ]);

    register_rest_route($ns, '/announcements/(?P<id>\d+)', [
        'methods' => 'PATCH',
        'permission_callback' => 'onyx_feature_require_admin',
        'callback' => function (WP_REST_Request $request) {
            $post = get_post((int) $request['id']);
            if (!$post || $post->post_type !== 'onyx_announcement') {
                return new WP_REST_Response(['message' => 'اعلان یافت نشد.'], 404);
            }
            $fields = [];
            if ($request->get_param('title') !== null) {
                $title = sanitize_text_field((string) $request->get_param('title'));
                $fields['post_title'] = $title;
                update_post_meta($post->ID, 'onyx_title', $title);
            }
            if ($request->get_param('message') !== null) {
                $message = sanitize_textarea_field((string) $request->get_param('message'));
                $fields['post_content'] = $message;
                update_post_meta($post->ID, 'onyx_message', $message);
            }
            if ($fields) {
                wp_update_post(['ID' => $post->ID] + $fields);
            }
            foreach (['image', 'link', 'starts_at', 'ends_at'] as $key) {
                if ($request->get_param($key) !== null) {
                    $value = $key === 'image' || $key === 'link'
                        ? esc_url_raw((string) $request->get_param($key))
                        : sanitize_text_field((string) $request->get_param($key));
                    update_post_meta($post->ID, 'onyx_' . $key, $value);
                }
            }
            if ($request->get_param('published') !== null) {
                update_post_meta($post->ID, 'onyx_published', $request->get_param('published') ? '1' : '0');
            }
            if ($request->get_param('link_text') !== null) {
                update_post_meta($post->ID, 'onyx_link_text', sanitize_text_field((string) $request->get_param('link_text')));
            }
            if ($request->get_param('priority') !== null) {
                update_post_meta($post->ID, 'onyx_priority', (string) max(0, min(100, (int) $request->get_param('priority'))));
            }
            if ($request->get_param('style') !== null) {
                $style = (string) $request->get_param('style');
                if (in_array($style, ['default', 'urgent', 'promo'], true)) {
                    update_post_meta($post->ID, 'onyx_style', $style);
                }
            }
            return new WP_REST_Response(onyx_feature_announcement(get_post($post->ID)), 200);
        },
    ]);

    register_rest_route($ns, '/announcements/(?P<id>\d+)', [
        'methods' => 'DELETE',
        'permission_callback' => 'onyx_feature_require_admin',
        'callback' => function (WP_REST_Request $request) {
            $post = get_post((int) $request['id']);
            if (!$post || $post->post_type !== 'onyx_announcement') {
                return new WP_REST_Response(['message' => 'اعلان یافت نشد.'], 404);
            }
            wp_delete_post($post->ID, true);
            return new WP_REST_Response(['deleted' => true], 200);
        },
    ]);

    // ---- Brand video settings ---------------------------------------------
    register_rest_route($ns, '/brand-video', [
        'methods' => 'GET',
        'permission_callback' => '__return_true',
        'callback' => function () {
            return new WP_REST_Response(onyx_feature_brand_video_config(), 200);
        },
    ]);

    register_rest_route($ns, '/settings/brand-video', [
        'methods' => 'GET',
        'permission_callback' => 'onyx_feature_require_admin',
        'callback' => function () {
            return new WP_REST_Response(onyx_feature_brand_video_config(), 200);
        },
    ]);

    register_rest_route($ns, '/settings/brand-video', [
        'methods' => 'POST',
        'permission_callback' => 'onyx_feature_require_admin',
        'callback' => function (WP_REST_Request $request) {
            $action = sanitize_text_field((string) $request->get_param('action'));

            if ($action === 'reset') {
                delete_option('onyx_brand_video');
                return new WP_REST_Response(onyx_feature_brand_video_config(), 200);
            }

            $videoUrl = onyx_feature_safe_url($request->get_param('video_url'));
            $posterUrl = onyx_feature_safe_url($request->get_param('poster_url'));
            if ($videoUrl === null) {
                return new WP_REST_Response(['message' => 'آدرس ویدیو نامعتبر است.'], 400);
            }
            if ($posterUrl === null) {
                return new WP_REST_Response(['message' => 'آدرس تصویر کاور نامعتبر است.'], 400);
            }

            $config = [
                'enabled' => (bool) $request->get_param('enabled'),
                'title' => sanitize_text_field((string) $request->get_param('title')),
                'description' => sanitize_textarea_field((string) $request->get_param('description')),
                'video_url' => $videoUrl,
                'poster_url' => $posterUrl,
                'updated_at' => gmdate('c'),
            ];
            update_option('onyx_brand_video', $config, false);
            return new WP_REST_Response(onyx_feature_brand_video_config(), 200);
        },
    ]);

    // ---- Telegram settings ------------------------------------------------
    register_rest_route($ns, '/settings/telegram', [
        'methods' => 'GET',
        'permission_callback' => 'onyx_feature_require_admin',
        'callback' => function () {
            $token = (string) get_option('onyx_telegram_token', '');
            return new WP_REST_Response([
                'configured' => $token !== '',
                'enabled' => (bool) get_option('onyx_telegram_enabled', false),
                // Never expose the token.
            ], 200);
        },
    ]);

    register_rest_route($ns, '/settings/telegram', [
        'methods' => 'POST',
        'permission_callback' => 'onyx_feature_require_admin',
        'callback' => function (WP_REST_Request $request) {
            $action = sanitize_text_field((string) $request->get_param('action'));

            if ($action === 'save') {
                $token = trim((string) $request->get_param('token'));
                if ($token === '') {
                    return new WP_REST_Response(['message' => 'توکن خالی است.'], 400);
                }
                update_option('onyx_telegram_token', $token, false);
                return new WP_REST_Response(['configured' => true, 'enabled' => (bool) get_option('onyx_telegram_enabled', false)], 200);
            }

            if ($action === 'toggle') {
                update_option('onyx_telegram_enabled', $request->get_param('enabled') ? true : false, false);
                return new WP_REST_Response(['configured' => (string) get_option('onyx_telegram_token', '') !== '', 'enabled' => (bool) get_option('onyx_telegram_enabled', false)], 200);
            }

            if ($action === 'test') {
                $token = (string) get_option('onyx_telegram_token', '');
                if ($token === '') {
                    return new WP_REST_Response(['ok' => false, 'message' => 'توکن ذخیره نشده است.'], 400);
                }
                $response = wp_remote_get('https://api.telegram.org/bot' . $token . '/getMe', ['timeout' => 15]);
                if (is_wp_error($response)) {
                    return new WP_REST_Response(['ok' => false, 'message' => 'اتصال به تلگرام ناموفق بود.'], 502);
                }
                $data = json_decode(wp_remote_retrieve_body($response), true);
                if (!is_array($data) || empty($data['ok'])) {
                    return new WP_REST_Response(['ok' => false, 'message' => 'تلگرام توکن را نپذیرفت.'], 400);
                }
                $bot = $data['result'] ?? [];
                return new WP_REST_Response([
                    'ok' => true,
                    'bot' => [
                        'id' => $bot['id'] ?? null,
                        'username' => $bot['username'] ?? null,
                        'first_name' => $bot['first_name'] ?? null,
                    ],
                ], 200);
            }

            return new WP_REST_Response(['message' => 'عملیات نامعتبر است.'], 400);
        },
    ]);
});

/* -------------------------------------------------------------------------- */
/* Support chat — persistent conversations + messages                         */
/*                                                                            */
/* A conversation is an `onyx_conversation` post; each message is an          */
/* `onyx_support` comment on that post. Guests are identified by an           */
/* unguessable key stored in an httpOnly cookie by the Next.js layer and      */
/* verified here on every read/write (ownership check).                       */
/* -------------------------------------------------------------------------- */

add_action('init', function () {
    register_post_type('onyx_conversation', [
        'labels' => [
            'name' => 'ONYX Conversations',
            'singular_name' => 'ONYX Conversation',
        ],
        'public' => false,
        'publicly_queryable' => false,
        'show_ui' => false,
        'show_in_rest' => false,
        'supports' => ['title'],
        'capabilities' => ['create_posts' => 'do_not_allow'],
        'map_meta_cap' => true,
    ]);
});

function onyx_support_departments() {
    return [
        'purchase' => 'مشاوره خرید و انتخاب عینک',
        'order' => 'پیگیری سفارش و ارسال',
        'after_sales' => 'پشتیبانی و خدمات پس از فروش',
        'business' => 'همکاری و امور تجاری',
        'other' => 'سایر موارد',
    ];
}

function onyx_support_department_label($id) {
    $departments = onyx_support_departments();
    return isset($departments[$id]) ? $departments[$id] : $departments['other'];
}

function onyx_support_len($value) {
    return function_exists('mb_strlen') ? mb_strlen((string) $value) : strlen((string) $value);
}

function onyx_support_guest_key(WP_REST_Request $request) {
    $key = sanitize_text_field((string) $request->get_param('guest_key'));
    return preg_match('/^[a-f0-9-]{36}$/i', $key) ? $key : '';
}

function onyx_support_messages($conversation_id) {
    $comments = get_comments([
        'post_id' => $conversation_id,
        'type' => 'onyx_support',
        'status' => 'approve',
        'orderby' => 'comment_date_gmt',
        'order' => 'ASC',
    ]);
    $messages = [];
    foreach ($comments as $comment) {
        $messages[] = [
            'id' => (string) $comment->comment_ID,
            'role' => get_comment_meta($comment->comment_ID, 'onyx_role', true) ?: 'customer',
            'author' => $comment->comment_author,
            'body' => $comment->comment_content,
            'date' => get_comment_date('c', $comment),
        ];
    }
    return $messages;
}

function onyx_support_last_message($conversation_id) {
    $comments = get_comments([
        'post_id' => $conversation_id,
        'type' => 'onyx_support',
        'status' => 'approve',
        'number' => 1,
        'orderby' => 'comment_date_gmt',
        'order' => 'DESC',
    ]);
    if (empty($comments)) {
        return ['body' => '', 'date' => null, 'role' => 'customer'];
    }
    $comment = $comments[0];
    return [
        'body' => $comment->comment_content,
        'date' => get_comment_date('c', $comment),
        'role' => get_comment_meta($comment->comment_ID, 'onyx_role', true) ?: 'customer',
    ];
}

function onyx_support_conversation($post, $with_messages = true) {
    $department = get_post_meta($post->ID, 'onyx_department', true) ?: 'other';
    $assignee = (int) get_post_meta($post->ID, 'onyx_assignee', true);
    $last = onyx_support_last_message($post->ID);
    $data = [
        'id' => (string) $post->ID,
        'department' => $department,
        'department_label' => onyx_support_department_label($department),
        'status' => get_post_meta($post->ID, 'onyx_status', true) ?: 'waiting',
        'name' => get_post_meta($post->ID, 'onyx_name', true),
        'phone' => get_post_meta($post->ID, 'onyx_phone', true),
        'subject' => get_post_meta($post->ID, 'onyx_subject', true) ?: onyx_support_department_label($department),
        'assignee' => $assignee > 0 ? (string) $assignee : null,
        'assignee_name' => $assignee > 0 ? get_the_author_meta('display_name', $assignee) : null,
        'unread' => (int) get_post_meta($post->ID, 'onyx_unread', true),
        'admin_unread' => (bool) get_post_meta($post->ID, 'onyx_admin_unread', true),
        'last_message' => $last['body'],
        'last_message_at' => $last['date'],
        'last_message_role' => $last['role'],
        'date_created' => get_the_date('c', $post),
        'updated_at' => get_post_modified_time('c', true, $post),
    ];
    if ($with_messages) {
        $data['messages'] = onyx_support_messages($post->ID);
    }
    return $data;
}

function onyx_support_add_message($conversation_id, $role, $author, $body) {
    $comment_id = wp_insert_comment([
        'comment_post_ID' => $conversation_id,
        'comment_type' => 'onyx_support',
        'comment_author' => sanitize_text_field($author),
        'comment_author_email' => '',
        'comment_author_url' => '',
        'comment_author_IP' => '127.0.0.1',
        'comment_date' => current_time('mysql'),
        'comment_date_gmt' => current_time('mysql', true),
        'comment_content' => $body,
        'comment_approved' => 1,
        'user_id' => 0,
    ]);
    if (!is_wp_error($comment_id) && $comment_id) {
        update_comment_meta($comment_id, 'onyx_role', $role);
    }
    return $comment_id;
}

function onyx_support_touch($conversation_id) {
    global $wpdb;
    $wpdb->update(
        $wpdb->posts,
        [
            'post_modified' => current_time('mysql'),
            'post_modified_gmt' => current_time('mysql', true),
        ],
        ['ID' => (int) $conversation_id]
    );
    clean_post_cache($conversation_id);
}

function onyx_support_rate_limit($bucket, $limit, $window) {
    $count = (int) get_transient($bucket);
    if ($count >= $limit) {
        return false;
    }
    set_transient($bucket, $count + 1, $window);
    return true;
}

/**
 * Best-effort Telegram notification. Reuses the existing bot token and only
 * sends when an admin chat id has been configured; never blocks the customer
 * request and never includes the message body.
 */
function onyx_support_notify($conversation_id, $text) {
    if (!get_option('onyx_telegram_enabled', false)) {
        return;
    }
    $token = (string) get_option('onyx_telegram_token', '');
    $chat_id = (string) get_option('onyx_telegram_chat_id', '');
    if ($token === '' || $chat_id === '') {
        return;
    }
    wp_remote_post('https://api.telegram.org/bot' . $token . '/sendMessage', [
        'timeout' => 12,
        'body' => [
            'chat_id' => $chat_id,
            'text' => $text,
            'disable_web_page_preview' => true,
        ],
    ]);
}

add_action('rest_api_init', function () {
    $ns = 'onyx/v1';

    // ---- Public: list the guest's own conversations ----------------------
    register_rest_route($ns, '/support/conversations', [
        'methods' => 'GET',
        'permission_callback' => '__return_true',
        'callback' => function (WP_REST_Request $request) {
            $guest_key = onyx_support_guest_key($request);
            if ($guest_key === '') {
                return new WP_REST_Response(['message' => 'نشست گفتگو یافت نشد.'], 401);
            }
            $posts = get_posts([
                'post_type' => 'onyx_conversation',
                'post_status' => 'publish',
                'posts_per_page' => 50,
                'orderby' => 'modified',
                'order' => 'DESC',
                'meta_query' => [[
                    'key' => 'onyx_guest_key',
                    'value' => $guest_key,
                    'compare' => '=',
                ]],
            ]);
            $items = array_map(function ($post) {
                return onyx_support_conversation($post, false);
            }, $posts);
            return new WP_REST_Response(['conversations' => $items], 200);
        },
    ]);

    // ---- Public: create a conversation -----------------------------------
    register_rest_route($ns, '/support/conversations', [
        'methods' => 'POST',
        'permission_callback' => '__return_true',
        'callback' => function (WP_REST_Request $request) {
            $ip = isset($_SERVER['REMOTE_ADDR']) ? $_SERVER['REMOTE_ADDR'] : 'unknown';
            if (!onyx_support_rate_limit('onyx_support_new_' . md5($ip), 8, HOUR_IN_SECONDS)) {
                return new WP_REST_Response(['message' => 'تلاش‌های زیاد؛ کمی بعد دوباره تلاش کنید.'], 429);
            }
            $guest_key = onyx_support_guest_key($request);
            if ($guest_key === '') {
                return new WP_REST_Response(['message' => 'نشست گفتگو یافت نشد.'], 401);
            }
            $departments = onyx_support_departments();
            $department = sanitize_text_field((string) $request->get_param('department'));
            if (!isset($departments[$department])) {
                return new WP_REST_Response(['message' => 'بخش پشتیبانی نامعتبر است.'], 400);
            }
            $name = sanitize_text_field((string) $request->get_param('name'));
            $phone = sanitize_text_field((string) $request->get_param('phone'));
            $body = sanitize_textarea_field((string) $request->get_param('body'));
            if ($name === '' || $body === '') {
                return new WP_REST_Response(['message' => 'نام و متن پیام الزامی است.'], 400);
            }
            if (onyx_support_len($body) > 2000) {
                return new WP_REST_Response(['message' => 'متن پیام بیش از حد طولانی است.'], 400);
            }
            $subject = onyx_support_department_label($department);
            $id = wp_insert_post([
                'post_type' => 'onyx_conversation',
                'post_status' => 'publish',
                'post_title' => $name . ' — ' . $subject,
                'meta_input' => [
                    'onyx_guest_key' => $guest_key,
                    'onyx_department' => $department,
                    'onyx_status' => 'waiting',
                    'onyx_name' => $name,
                    'onyx_phone' => $phone,
                    'onyx_subject' => $subject,
                    'onyx_assignee' => '0',
                    'onyx_unread' => '0',
                    'onyx_admin_unread' => '1',
                ],
            ], true);
            if (is_wp_error($id)) {
                return new WP_REST_Response(['message' => 'ایجاد گفتگو ناموفق بود.'], 500);
            }
            onyx_support_add_message($id, 'customer', $name, $body);
            onyx_support_touch($id);
            onyx_support_notify($id, 'گفتگوی جدید پشتیبانی ONYX — بخش: ' . $subject . ' — /admin/support');
            return new WP_REST_Response(onyx_support_conversation(get_post($id), true), 201);
        },
    ]);

    // ---- Public: read one conversation (ownership enforced) --------------
    register_rest_route($ns, '/support/conversations/(?P<id>\d+)', [
        'methods' => 'GET',
        'permission_callback' => '__return_true',
        'callback' => function (WP_REST_Request $request) {
            $guest_key = onyx_support_guest_key($request);
            if ($guest_key === '') {
                return new WP_REST_Response(['message' => 'نشست گفتگو یافت نشد.'], 401);
            }
            $post = get_post((int) $request['id']);
            if (!$post || $post->post_type !== 'onyx_conversation' || get_post_meta($post->ID, 'onyx_guest_key', true) !== $guest_key) {
                return new WP_REST_Response(['message' => 'گفتگو یافت نشد.'], 404);
            }
            update_post_meta($post->ID, 'onyx_unread', '0');
            return new WP_REST_Response(onyx_support_conversation($post, true), 200);
        },
    ]);

    // ---- Public: append a customer message -------------------------------
    register_rest_route($ns, '/support/conversations/(?P<id>\d+)/messages', [
        'methods' => 'POST',
        'permission_callback' => '__return_true',
        'callback' => function (WP_REST_Request $request) {
            $ip = isset($_SERVER['REMOTE_ADDR']) ? $_SERVER['REMOTE_ADDR'] : 'unknown';
            if (!onyx_support_rate_limit('onyx_support_msg_' . md5($ip), 30, 10 * MINUTE_IN_SECONDS)) {
                return new WP_REST_Response(['message' => 'تلاش‌های زیاد؛ کمی بعد دوباره تلاش کنید.'], 429);
            }
            $guest_key = onyx_support_guest_key($request);
            if ($guest_key === '') {
                return new WP_REST_Response(['message' => 'نشست گفتگو یافت نشد.'], 401);
            }
            $post = get_post((int) $request['id']);
            if (!$post || $post->post_type !== 'onyx_conversation' || get_post_meta($post->ID, 'onyx_guest_key', true) !== $guest_key) {
                return new WP_REST_Response(['message' => 'گفتگو یافت نشد.'], 404);
            }
            if (get_post_meta($post->ID, 'onyx_status', true) === 'closed') {
                return new WP_REST_Response(['message' => 'این گفتگو بسته شده است.'], 409);
            }
            $body = sanitize_textarea_field((string) $request->get_param('body'));
            if ($body === '' || onyx_support_len($body) > 2000) {
                return new WP_REST_Response(['message' => 'متن پیام نامعتبر است.'], 400);
            }
            $name = get_post_meta($post->ID, 'onyx_name', true) ?: 'مهمان';
            onyx_support_add_message($post->ID, 'customer', $name, $body);
            update_post_meta($post->ID, 'onyx_status', 'waiting');
            update_post_meta($post->ID, 'onyx_admin_unread', '1');
            onyx_support_touch($post->ID);
            onyx_support_notify($post->ID, 'پیام جدید مشتری در گفتگوی ONYX — بخش: ' . onyx_support_department_label(get_post_meta($post->ID, 'onyx_department', true)) . ' — /admin/support');
            return new WP_REST_Response(onyx_support_conversation(get_post($post->ID), true), 201);
        },
    ]);

    // ---- Public: close a conversation ------------------------------------
    register_rest_route($ns, '/support/conversations/(?P<id>\d+)/close', [
        'methods' => 'POST',
        'permission_callback' => '__return_true',
        'callback' => function (WP_REST_Request $request) {
            $guest_key = onyx_support_guest_key($request);
            if ($guest_key === '') {
                return new WP_REST_Response(['message' => 'نشست گفتگو یافت نشد.'], 401);
            }
            $post = get_post((int) $request['id']);
            if (!$post || $post->post_type !== 'onyx_conversation' || get_post_meta($post->ID, 'onyx_guest_key', true) !== $guest_key) {
                return new WP_REST_Response(['message' => 'گفتگو یافت نشد.'], 404);
            }
            update_post_meta($post->ID, 'onyx_status', 'closed');
            onyx_support_touch($post->ID);
            return new WP_REST_Response(onyx_support_conversation(get_post($post->ID), true), 200);
        },
    ]);

    // ---- Admin: list conversations with filters --------------------------
    register_rest_route($ns, '/admin/support/conversations', [
        'methods' => 'GET',
        'permission_callback' => 'onyx_feature_require_admin',
        'callback' => function (WP_REST_Request $request) {
            $status = sanitize_text_field((string) $request->get_param('status'));
            $department = sanitize_text_field((string) $request->get_param('department'));
            $search = sanitize_text_field((string) $request->get_param('search'));
            $page = max(1, (int) $request->get_param('page'));
            $per_page = min(50, max(1, (int) $request->get_param('per_page')));

            $posts = get_posts([
                'post_type' => 'onyx_conversation',
                'post_status' => 'publish',
                'posts_per_page' => 200,
                'orderby' => 'modified',
                'order' => 'DESC',
            ]);

            $departments = onyx_support_departments();
            $items = [];
            foreach ($posts as $post) {
                $item = onyx_support_conversation($post, false);
                if ($status !== '' && $item['status'] !== $status) {
                    continue;
                }
                if ($department !== '' && $item['department'] !== $department) {
                    continue;
                }
                if ($search !== '') {
                    $needle = function_exists('mb_strtolower') ? mb_strtolower($search) : strtolower($search);
                    $haystack = $item['name'] . ' ' . $item['phone'] . ' ' . $item['subject'] . ' ' . $item['last_message'];
                    $haystack = function_exists('mb_strtolower') ? mb_strtolower($haystack) : strtolower($haystack);
                    if (strpos($haystack, $needle) === false) {
                        continue;
                    }
                }
                $items[] = $item;
            }

            $total = count($items);
            $total_pages = max(1, (int) ceil($total / $per_page));
            $offset = ($page - 1) * $per_page;
            $paged = array_slice($items, $offset, $per_page);

            $unanswered = 0;
            foreach ($posts as $post) {
                if (get_post_meta($post->ID, 'onyx_admin_unread', true)) {
                    $unanswered++;
                }
            }

            return new WP_REST_Response([
                'conversations' => $paged,
                'total' => $total,
                'page' => $page,
                'per_page' => $per_page,
                'total_pages' => $total_pages,
                'unanswered' => $unanswered,
                'assignees' => onyx_feature_assignees(),
                'departments' => array_map(function ($id, $label) {
                    return ['id' => $id, 'label' => $label];
                }, array_keys($departments), array_values($departments)),
            ], 200);
        },
    ]);

    // ---- Admin: read one conversation ------------------------------------
    register_rest_route($ns, '/admin/support/conversations/(?P<id>\d+)', [
        'methods' => 'GET',
        'permission_callback' => 'onyx_feature_require_admin',
        'callback' => function (WP_REST_Request $request) {
            $post = get_post((int) $request['id']);
            if (!$post || $post->post_type !== 'onyx_conversation') {
                return new WP_REST_Response(['message' => 'گفتگو یافت نشد.'], 404);
            }
            update_post_meta($post->ID, 'onyx_admin_unread', '0');
            return new WP_REST_Response(onyx_support_conversation($post, true), 200);
        },
    ]);

    // ---- Admin: update status / assignee ---------------------------------
    register_rest_route($ns, '/admin/support/conversations/(?P<id>\d+)', [
        'methods' => 'PATCH',
        'permission_callback' => 'onyx_feature_require_admin',
        'callback' => function (WP_REST_Request $request) {
            $post = get_post((int) $request['id']);
            if (!$post || $post->post_type !== 'onyx_conversation') {
                return new WP_REST_Response(['message' => 'گفتگو یافت نشد.'], 404);
            }
            $status = sanitize_text_field((string) $request->get_param('status'));
            if (in_array($status, ['open', 'waiting', 'answered', 'closed'], true)) {
                update_post_meta($post->ID, 'onyx_status', $status);
            }
            if ($request->get_param('assignee') !== null) {
                $assignee = (int) $request->get_param('assignee');
                update_post_meta($post->ID, 'onyx_assignee', $assignee > 0 ? (string) $assignee : '0');
            }
            onyx_support_touch($post->ID);
            return new WP_REST_Response(onyx_support_conversation(get_post($post->ID), true), 200);
        },
    ]);

    // ---- Admin: reply -----------------------------------------------------
    register_rest_route($ns, '/admin/support/conversations/(?P<id>\d+)/reply', [
        'methods' => 'POST',
        'permission_callback' => 'onyx_feature_require_admin',
        'callback' => function (WP_REST_Request $request) {
            $post = get_post((int) $request['id']);
            if (!$post || $post->post_type !== 'onyx_conversation') {
                return new WP_REST_Response(['message' => 'گفتگو یافت نشد.'], 404);
            }
            $body = sanitize_textarea_field((string) $request->get_param('body'));
            if ($body === '' || onyx_support_len($body) > 2000) {
                return new WP_REST_Response(['message' => 'متن پاسخ نامعتبر است.'], 400);
            }
            $author = wp_get_current_user()->display_name ?: 'پشتیبانی';
            onyx_support_add_message($post->ID, 'support', $author, $body);
            update_post_meta($post->ID, 'onyx_status', 'answered');
            update_post_meta($post->ID, 'onyx_admin_unread', '0');
            $unread = (int) get_post_meta($post->ID, 'onyx_unread', true);
            update_post_meta($post->ID, 'onyx_unread', (string) ($unread + 1));
            onyx_support_touch($post->ID);
            return new WP_REST_Response(onyx_support_conversation(get_post($post->ID), true), 201);
        },
    ]);
});