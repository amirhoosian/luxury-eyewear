<?php
/**
 * Plugin Name: ONYX Headless Auth
 * Description: JWT-based customer authentication bridge for the ONYX SHOP headless
 *              Next.js storefront. Issues short-lived JWTs for login/register and
 *              validates them (Authorization: Bearer) on Store API requests so the
 *              customer is recognized by WooCommerce.
 * Version: 1.0.0
 * Requires PHP: 8.0
 *
 * WHY THIS EXISTS
 * WordPress cookies cannot be shared with the Next.js frontend on a different
 * origin, and WooCommerce consumer secrets must never reach the browser. This
 * plugin exposes three endpoints under /wp-json/onyx/v1 and authenticates the
 * Store API from a Bearer token supplied by the Next.js server layer.
 *
 * SECURITY
 * - JWTs are signed HS256 with a secret from the ONYX_JWT_SECRET constant
 *   (define it in wp-config.php). Tokens expire after ONYX_JWT_TTL seconds.
 * - Login is rate-limited per IP using a transient.
 * - No password is ever stored in the token.
 *
 * Install: place this file in wp-content/mu-plugins/onyx-headless-auth.php
 */

if (!defined('ABSPATH')) {
    exit;
}

/**
 * Ensure the custom `onyx_manager` role exists with store-management caps.
 * Managers can manage products/orders/customers but NOT users/roles/settings.
 */
add_action('init', function () {
    if (!get_role('onyx_manager')) {
        add_role(
            'onyx_manager',
            'ONYX Manager',
            [
                'read' => true,
                'edit_products' => true,
                'edit_shop_orders' => true,
                'edit_shop_coupons' => true,
                'edit_product_terms' => true,
                'list_users' => false,
                'manage_options' => false,
                'edit_users' => false,
                'promote_users' => false,
                'remove_users' => false,
            ]
        );
    }
}, 1);

const ONYX_JWT_TTL_DEFAULT = 60 * 60 * 24 * 7; // 7 days

function onyx_jwt_secret(): string {
    if (defined('ONYX_JWT_SECRET') && ONYX_JWT_SECRET) {
        return ONYX_JWT_SECRET;
    }
    // Fallback to WP salts so it still works out-of-the-box; NOT for production.
    return wp_salt('auth');
}

function onyx_b64url_encode(string $data): string {
    return rtrim(strtr(base64_encode($data), '+/', '-_'), '=');
}

function onyx_b64url_decode(string $data): string {
    return base64_decode(strtr($data, '-_', '+/'));
}

function onyx_jwt_sign(string $headerJson, string $payloadJson): string {
    $segments = onyx_b64url_encode($headerJson) . '.' . onyx_b64url_encode($payloadJson);
    $sig = hash_hmac('sha256', $segments, onyx_jwt_secret(), true);
    return $segments . '.' . onyx_b64url_encode($sig);
}

function onyx_jwt_encode(array $payload): string {
    $header = ['alg' => 'HS256', 'typ' => 'JWT'];
    $payload = array_merge($payload, [
        'iat' => time(),
        'exp' => time() + (defined('ONYX_JWT_TTL') ? ONYX_JWT_TTL : ONYX_JWT_TTL_DEFAULT),
    ]);
    return onyx_jwt_sign(wp_json_encode($header), wp_json_encode($payload));
}

/**
 * Validate a JWT. Returns the decoded payload array, or null if invalid/expired.
 */
function onyx_jwt_decode(string $token): ?array {
    $parts = explode('.', $token);
    if (count($parts) !== 3) {
        return null;
    }
    [$h64, $p64, $s64] = $parts;
    $expected = onyx_b64url_encode(hash_hmac('sha256', "$h64.$p64", onyx_jwt_secret(), true));
    if (!hash_equals($expected, $s64)) {
        return null;
    }
    $payload = json_decode(onyx_b64url_decode($p64), true);
    if (!is_array($payload)) {
        return null;
    }
    if (isset($payload['exp']) && time() >= (int) $payload['exp']) {
        return null;
    }
    return $payload;
}

function onyx_extract_bearer(): ?string {
    $header = '';
    if (isset($_SERVER['HTTP_AUTHORIZATION'])) {
        $header = $_SERVER['HTTP_AUTHORIZATION'];
    } elseif (function_exists('getallheaders')) {
        foreach (getallheaders() as $name => $value) {
            if (strtolower($name) === 'authorization') {
                $header = $value;
                break;
            }
        }
    }
    if (preg_match('/Bearer\s+(.+)/i', $header, $m)) {
        return trim($m[1]);
    }
    return null;
}

/**
 * On the Store API, if a valid Bearer token is present, set the current user
 * so WooCommerce treats the request as authenticated (cart/nonce issued).
 */
add_filter('determine_current_user', function ($user_id) {
    if ($user_id) {
        return $user_id;
    }
    $token = onyx_extract_bearer();
    if (!$token) {
        return $user_id;
    }
    $payload = onyx_jwt_decode($token);
    if (!$payload || empty($payload['sub'])) {
        return $user_id;
    }
    $wp_user = get_user_by('id', (int) $payload['sub']);
    return $wp_user ? $wp_user->ID : $user_id;
}, 99);

function onyx_public_user(?WP_User $user): array {
    if (!$user) {
        return null;
    }
    return [
        'id' => (string) $user->ID,
        'email' => $user->user_email,
        'first_name' => $user->first_name,
        'last_name' => $user->last_name,
    ];
}

function onyx_issue_token(WP_User $user): string {
    return onyx_jwt_encode([
        'sub' => (string) $user->ID,
        'email' => $user->user_email,
    ]);
}

/** Simple per-IP rate limit for auth endpoints. */
function onyx_rate_limited(string $bucket, int $limit, int $window): bool {
    $ip = isset($_SERVER['REMOTE_ADDR']) ? $_SERVER['REMOTE_ADDR'] : 'unknown';
    $key = 'onyx_rl_' . md5($bucket . '|' . $ip);
    $count = (int) get_transient($key);
    if ($count >= $limit) {
        return true;
    }
    set_transient($key, $count + 1, $window);
    return false;
}

function onyx_handle_login(WP_REST_Request $request): WP_REST_Response {
    if (onyx_rate_limited('login', 10, 60)) {
        return new WP_REST_Response(['message' => 'تلاش‌های زیاد؛ کمی بعد دوباره تلاش کنید.'], 429);
    }
    $email = strtolower(trim((string) $request->get_param('email')));
    $password = (string) $request->get_param('password');
    if (!$email || !$password) {
        return new WP_REST_Response(['message' => 'ایمیل و رمز عبور الزامی است.'], 400);
    }
    $user = get_user_by('email', $email);
    if (!$user || !wp_check_password($password, $user->user_pass, $user->ID)) {
        return new WP_REST_Response(['message' => 'ایمیل یا رمز عبور نادرست است.'], 401);
    }
    return new WP_REST_Response([
        'token' => onyx_issue_token($user),
        'user' => onyx_public_user($user),
    ], 200);
}

function onyx_handle_register(WP_REST_Request $request): WP_REST_Response {
    if (onyx_rate_limited('register', 5, 60)) {
        return new WP_REST_Response(['message' => 'تلاش‌های زیاد؛ کمی بعد دوباره تلاش کنید.'], 429);
    }
    $first = sanitize_text_field((string) $request->get_param('first_name'));
    $last = sanitize_text_field((string) $request->get_param('last_name'));
    $email = strtolower(trim((string) $request->get_param('email')));
    $password = (string) $request->get_param('password');
    $phone = sanitize_text_field((string) $request->get_param('phone'));

    if (!$first || !$last || !is_email($email) || strlen($password) < 12) {
        return new WP_REST_Response(['message' => 'اطلاعات ثبت‌نام معتبر نیست.'], 400);
    }
    if (email_exists($email)) {
        return new WP_REST_Response(['message' => 'با این ایمیل قبلاً حساب ساخته شده است.'], 409);
    }

    $user_id = wp_create_user($email, $password, $email);
    if (is_wp_error($user_id)) {
        return new WP_REST_Response(['message' => 'ثبت‌نام ممکن نشد.'], 400);
    }
    wp_update_user([
        'ID' => $user_id,
        'first_name' => $first,
        'last_name' => $last,
        'role' => 'customer',
    ]);
    if ($phone) {
        update_user_meta($user_id, 'billing_phone', $phone);
    }

    $user = get_user_by('id', $user_id);
    return new WP_REST_Response([
        'token' => onyx_issue_token($user),
        'user' => onyx_public_user($user),
    ], 201);
}

function onyx_handle_me(): WP_REST_Response {
    $user = wp_get_current_user();
    if (!$user || !$user->exists()) {
        return new WP_REST_Response(['message' => 'نشست نامعتبر است.'], 401);
    }
    return new WP_REST_Response(['user' => onyx_public_user($user)], 200);
}

function onyx_handle_logout(): WP_REST_Response {
    // Stateless JWTs: the client discards the token. Nothing to revoke here.
    return new WP_REST_Response(['ok' => true], 200);
}

add_action('rest_api_init', function () {
    register_rest_route('onyx/v1', '/login', [
        'methods' => 'POST',
        'callback' => 'onyx_handle_login',
        'permission_callback' => '__return_true',
    ]);
    register_rest_route('onyx/v1', '/register', [
        'methods' => 'POST',
        'callback' => 'onyx_handle_register',
        'permission_callback' => '__return_true',
    ]);
    register_rest_route('onyx/v1', '/me', [
        'methods' => 'GET',
        'callback' => 'onyx_handle_me',
        'permission_callback' => '__return_true',
    ]);
    register_rest_route('onyx/v1', '/logout', [
        'methods' => 'GET',
        'callback' => 'onyx_handle_logout',
        'permission_callback' => '__return_true',
    ]);
});