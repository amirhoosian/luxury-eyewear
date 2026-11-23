<?php
/**
 * Plugin Name: ONYX Order Flow
 * Description: Manual card-to-card payment receipts and the private receipt
 *              store for the ONYX SHOP headless storefront. Payment approval
 *              and fulfilment transitions are performed by the Next.js admin
 *              API through WooCommerce order meta; this plugin only writes a
 *              receipt (never marks an order paid) and streams it back to the
 *              order owner or an administrator.
 * Version: 1.0.0
 * Requires PHP: 8.0
 *
 * SECURITY
 * - Receipts are stored OUTSIDE the public uploads directory, in
 *   wp-content/uploads/onyx-private-receipts, guarded by .htaccess/index.php.
 * - Upload and download require a valid ONYX JWT (customer) or a WordPress
 *   capability (administrator). Ownership is checked against the order.
 * - File type, extension, MIME and size are validated server-side.
 * - The payment-info endpoint is protected by WooCommerce API-key
 *   authentication (namespace `wc-onyx/v1`) and a manage_woocommerce check.
 */

if (!defined('ABSPATH')) {
    exit;
}

const ONYX_RECEIPT_MAX_BYTES = 5 * 1024 * 1024;

function onyx_order_flow_is_admin(): bool {
    return current_user_can('manage_woocommerce') || current_user_can('manage_options');
}

function onyx_order_flow_is_logged_in(): bool {
    return get_current_user_id() > 0;
}

function onyx_order_flow_order(int $order_id) {
    if ($order_id <= 0 || !function_exists('wc_get_order')) {
        return null;
    }
    $order = wc_get_order($order_id);
    return $order instanceof WC_Order ? $order : null;
}

function onyx_order_flow_can_access_order(WC_Order $order): bool {
    if (onyx_order_flow_is_admin()) {
        return true;
    }
    $user_id = get_current_user_id();
    return $user_id > 0 && (int) $order->get_customer_id() === $user_id;
}

function onyx_order_flow_json_list($value): array {
    if (is_array($value)) {
        return $value;
    }
    if (is_string($value) && $value !== '') {
        $decoded = json_decode($value, true);
        return is_array($decoded) ? $decoded : [];
    }
    return [];
}

function onyx_order_flow_payments(WC_Order $order): array {
    return onyx_order_flow_json_list($order->get_meta('onyx_payments'));
}

function onyx_order_flow_history(WC_Order $order): array {
    return onyx_order_flow_json_list($order->get_meta('onyx_status_history'));
}

function onyx_order_flow_private_dir(): string {
    return WP_CONTENT_DIR . '/uploads/onyx-private-receipts';
}

function onyx_order_flow_prepare_private_dir(): ?string {
    $dir = onyx_order_flow_private_dir();
    if (!wp_mkdir_p($dir)) {
        return null;
    }
    $htaccess = $dir . '/.htaccess';
    if (!file_exists($htaccess)) {
        @file_put_contents(
            $htaccess,
            "# Private ONYX payment receipts. Never serve directly.\n"
            . "<IfModule mod_authz_core.c>\n  Require all denied\n</IfModule>\n"
            . "<IfModule !mod_authz_core.c>\n  Order deny,allow\n  Deny from all\n</IfModule>\n"
        );
    }
    $index = $dir . '/index.php';
    if (!file_exists($index)) {
        @file_put_contents($index, "<?php\n// Silence is golden.\n");
    }
    return $dir;
}

function onyx_order_flow_payment_summary(array $payment): array {
    unset($payment['receipt_file']);
    return $payment;
}

function onyx_order_flow_error(string $message, int $status): WP_REST_Response {
    return new WP_REST_Response(['message' => $message], $status);
}

/* -------------------------------------------------------------------------- */
/* Customer receipt upload                                                    */
/* -------------------------------------------------------------------------- */

function onyx_order_flow_upload_receipt(WP_REST_Request $request): WP_REST_Response {
    $order = onyx_order_flow_order((int) $request['id']);
    if (!$order) {
        return onyx_order_flow_error('سفارش پیدا نشد.', 404);
    }
    if (!$order->get_customer_id() || (int) $order->get_customer_id() !== get_current_user_id()) {
        return onyx_order_flow_error('دسترسی به این سفارش مجاز نیست.', 403);
    }

    $payment_status = (string) $order->get_meta('onyx_payment_status');
    if ($payment_status === 'receipt_submitted') {
        return onyx_order_flow_error('رسید پرداخت قبلی شما در انتظار بررسی است؛ نیازی به ارسال دوباره نیست.', 409);
    }
    if ($payment_status === 'approved') {
        return onyx_order_flow_error('پرداخت این سفارش قبلاً تأیید شده است.', 409);
    }
    $woo_status = $order->get_status();
    if (in_array($woo_status, ['cancelled', 'refunded', 'completed', 'failed'], true)) {
        return onyx_order_flow_error('در وضعیت فعلی سفارش امکان ارسال رسید وجود ندارد.', 409);
    }

    $files = $request->get_file_params();
    if (!isset($files['receipt']) && isset($_FILES['receipt'])) {
        $files = $_FILES; // phpcs:ignore WordPress.Security.ValidatedSanitizedInput.InputNotSanitized -- Uploaded file metadata is validated below.
    }
    $file = isset($files['receipt']) ? $files['receipt'] : null;
    if (!is_array($file) || !isset($file['tmp_name'], $file['name'], $file['size'], $file['error'])) {
        return onyx_order_flow_error('فایل رسید پرداخت را انتخاب کنید.', 400);
    }
    if ((int) $file['error'] !== UPLOAD_ERR_OK) {
        $messages = [
            UPLOAD_ERR_INI_SIZE => 'حجم فایل از حد مجاز سرور بیشتر است.',
            UPLOAD_ERR_FORM_SIZE => 'حجم فایل از حد مجاز بیشتر است.',
            UPLOAD_ERR_PARTIAL => 'فایل به‌طور کامل آپلود نشد؛ دوباره تلاش کنید.',
            UPLOAD_ERR_NO_FILE => 'فایل رسید پرداخت را انتخاب کنید.',
        ];
        return onyx_order_flow_error($messages[(int) $file['error']] ?? 'آپلود فایل ممکن نشد.', 400);
    }

    $size = (int) $file['size'];
    if ($size <= 0) {
        return onyx_order_flow_error('فایل رسید خالی است.', 400);
    }
    if ($size > ONYX_RECEIPT_MAX_BYTES) {
        return onyx_order_flow_error('حجم فایل رسید نباید بیشتر از ۵ مگابایت باشد.', 413);
    }

    $allowed = [
        'pdf'  => 'application/pdf',
        'jpg'  => 'image/jpeg',
        'jpeg' => 'image/jpeg',
        'png'  => 'image/png',
        'webp' => 'image/webp',
    ];
    $checked = wp_check_filetype_and_ext($file['tmp_name'], $file['name'], $allowed);
    $extension = isset($checked['ext']) ? strtolower((string) $checked['ext']) : '';
    $mime = isset($checked['type']) ? strtolower((string) $checked['type']) : '';
    if (!$extension || !isset($allowed[$extension]) || $mime !== $allowed[$extension]) {
        return onyx_order_flow_error('فرمت فایل رسید باید PDF، JPG، PNG یا WEBP باشد.', 400);
    }

    if (function_exists('finfo_open')) {
        $finfo = finfo_open(FILEINFO_MIME_TYPE);
        if ($finfo) {
            $detected = strtolower((string) finfo_file($finfo, $file['tmp_name']));
            finfo_close($finfo);
            if ($detected && $detected !== $mime) {
                return onyx_order_flow_error('نوع واقعی فایل با پسوند آن هم‌خوانی ندارد.', 400);
            }
        }
    }

    if (!is_uploaded_file($file['tmp_name'])) {
        return onyx_order_flow_error('آپلود فایل معتبر نیست.', 400);
    }
    if (!is_file($file['tmp_name'])) {
        return onyx_order_flow_error('فایل آپلودشده در دسترس نیست.', 400);
    }

    // Short-lived per-order lock prevents a double-click from racing two files
    // into the same review state.
    $lock_key = 'onyx_receipt_upload_' . $order->get_id();
    if (get_transient($lock_key)) {
        return onyx_order_flow_error('ارسال رسید در حال پردازش است؛ چند لحظه بعد دوباره تلاش کنید.', 409);
    }
    set_transient($lock_key, 1, 30);

    $dir = onyx_order_flow_prepare_private_dir();
    if (!$dir) {
        delete_transient($lock_key);
        return onyx_order_flow_error('محل ذخیرهٔ رسید در دسترس نیست.', 500);
    }

    $stored_name = sprintf(
        'receipt-order-%d-%s.%s',
        $order->get_id(),
        wp_generate_password(24, false, false),
        $extension
    );
    $target = trailingslashit($dir) . $stored_name;
    if (!move_uploaded_file($file['tmp_name'], $target)) {
        delete_transient($lock_key);
        return onyx_order_flow_error('ذخیرهٔ فایل رسید ممکن نشد.', 500);
    }
    @chmod($target, 0640);

    $payments = onyx_order_flow_payments($order);
    $next_id = 1;
    foreach ($payments as $payment) {
        $next_id = max($next_id, (int) ($payment['id'] ?? 0) + 1);
    }
    $reference = sanitize_text_field((string) $request->get_param('reference_number'));

    $payment = [
        'id'               => $next_id,
        'status'           => 'awaiting_review',
        'amount'           => (string) $order->get_total(),
        'currency'         => (string) $order->get_currency(),
        'reference_number' => $reference !== '' ? $reference : null,
        'submitted_at'     => gmdate('c'),
        'reviewed_at'      => null,
        'reviewed_by'      => null,
        'rejection_reason' => null,
        'receipt_file'     => $stored_name,
        'receipt_name'     => sanitize_file_name((string) $file['name']),
        'receipt_mime'     => $mime,
    ];
    $payments[] = $payment;

    $history = onyx_order_flow_history($order);
    $history[] = [
        'at'       => gmdate('c'),
        'kind'     => 'payment',
        'from'     => $payment_status !== '' ? $payment_status : 'awaiting_payment',
        'to'       => 'receipt_submitted',
        'actor'    => 'customer:' . get_current_user_id(),
    ];

    $order->update_meta_data('onyx_payments', wp_json_encode($payments));
    $order->update_meta_data('onyx_payment_status', 'receipt_submitted');
    if (!(string) $order->get_meta('onyx_fulfillment_status')) {
        $order->update_meta_data('onyx_fulfillment_status', 'awaiting_payment');
    }
    $order->update_meta_data('onyx_status_history', wp_json_encode($history));
    if (!in_array($woo_status, ['on-hold', 'processing'], true)) {
        $order->set_status('on-hold', 'رسید پرداخت توسط مشتری ارسال شد و در انتظار تأیید مدیریت است.');
    }
    if (false === $order->save()) {
        delete_transient($lock_key);
        @unlink($target);
        return onyx_order_flow_error('ثبت رسید در سفارش ممکن نشد؛ دوباره تلاش کنید.', 500);
    }
    delete_transient($lock_key);

    return new WP_REST_Response([
        'message' => 'رسید پرداخت شما دریافت شد و سفارش در انتظار تأیید مدیریت است.',
        'payment' => onyx_order_flow_payment_summary($payment),
        'order'   => [
            'id'             => $order->get_id(),
            'order_number'   => '#' . $order->get_order_number(),
            'payment_status' => 'receipt_submitted',
            'stage'          => 'payment_review',
        ],
    ], 201);
}

/* -------------------------------------------------------------------------- */
/* Private receipt download                                                   */
/* -------------------------------------------------------------------------- */

function onyx_order_flow_download_receipt(WP_REST_Request $request) {
    $order = onyx_order_flow_order((int) $request['id']);
    if (!$order) {
        return onyx_order_flow_error('سفارش پیدا نشد.', 404);
    }
    if (!onyx_order_flow_can_access_order($order)) {
        return onyx_order_flow_error('دسترسی به این رسید مجاز نیست.', 403);
    }

    $payments = onyx_order_flow_payments($order);
    $wanted = (int) $request->get_param('payment');
    $selected = null;
    foreach ($payments as $payment) {
        if ($wanted > 0 && (int) ($payment['id'] ?? 0) === $wanted) {
            $selected = $payment;
        }
        if ($wanted <= 0 && !empty($payment['receipt_file'])) {
            $selected = $payment;
        }
    }
    if (!$selected || empty($selected['receipt_file'])) {
        return onyx_order_flow_error('رسیدی برای این سفارش ثبت نشده است.', 404);
    }

    $dir = realpath(onyx_order_flow_private_dir());
    $file = realpath(trailingslashit(onyx_order_flow_private_dir()) . basename((string) $selected['receipt_file']));
    if (!$dir || !$file || strpos($file, $dir . DIRECTORY_SEPARATOR) !== 0 || !is_file($file)) {
        return onyx_order_flow_error('فایل رسید در دسترس نیست.', 404);
    }

    $mime = (string) ($selected['receipt_mime'] ?? 'application/octet-stream');
    $name = (string) ($selected['receipt_name'] ?? basename($file));
    $safe_name = preg_replace('/[^A-Za-z0-9._-]/', '_', $name) ?: 'receipt';

    nocache_headers();
    header('Content-Type: ' . $mime);
    header('Content-Length: ' . (string) filesize($file));
    header('Content-Disposition: inline; filename="' . $safe_name . '"');
    header('X-Content-Type-Options: nosniff');
    header('Cache-Control: private, no-store, max-age=0');
    readfile($file);
    exit;
}

/* -------------------------------------------------------------------------- */
/* Store payment information (server-to-server)                               */
/* -------------------------------------------------------------------------- */

function onyx_order_flow_payment_info(): WP_REST_Response {
    $settings = get_option('woocommerce_bacs_settings', []);
    $settings = is_array($settings) ? $settings : [];
    $accounts = get_option('woocommerce_bacs_accounts', []);
    $accounts = is_array($accounts) ? $accounts : [];

    $clean_accounts = [];
    foreach ($accounts as $account) {
        if (!is_array($account)) {
            continue;
        }
        $clean = [
            'account_name'   => sanitize_text_field((string) ($account['account_name'] ?? '')),
            'bank_name'      => sanitize_text_field((string) ($account['bank_name'] ?? '')),
            'account_number' => sanitize_text_field((string) ($account['account_number'] ?? '')),
            'sort_code'      => sanitize_text_field((string) ($account['sort_code'] ?? '')),
            'iban'           => sanitize_text_field((string) ($account['iban'] ?? '')),
            'bic'            => sanitize_text_field((string) ($account['bic'] ?? '')),
        ];
        if (implode('', $clean) !== '') {
            $clean_accounts[] = $clean;
        }
    }

    if (empty($clean_accounts)) {
        $legacy = [
            'account_name'   => sanitize_text_field((string) ($settings['account_name'] ?? '')),
            'bank_name'      => sanitize_text_field((string) ($settings['bank_name'] ?? '')),
            'account_number' => sanitize_text_field((string) ($settings['account_number'] ?? '')),
            'sort_code'      => sanitize_text_field((string) ($settings['sort_code'] ?? '')),
            'iban'           => sanitize_text_field((string) ($settings['iban'] ?? '')),
            'bic'            => sanitize_text_field((string) ($settings['bic'] ?? '')),
        ];
        if (implode('', $legacy) !== '') {
            $clean_accounts[] = $legacy;
        }
    }

    return new WP_REST_Response([
        'gateway' => [
            'id'          => 'bacs',
            'title'       => sanitize_text_field((string) ($settings['title'] ?? 'انتقال بانکی (کارت به کارت)')),
            'description' => sanitize_textarea_field((string) ($settings['description'] ?? '')),
            'enabled'     => (($settings['enabled'] ?? 'no') === 'yes'),
        ],
        'instructions' => sanitize_textarea_field((string) ($settings['instructions'] ?? '')),
        'accounts'     => $clean_accounts,
    ]);
}

/* -------------------------------------------------------------------------- */
/* Routes                                                                     */
/* -------------------------------------------------------------------------- */

add_action('rest_api_init', function () {
    register_rest_route('onyx/v1', '/orders/(?P<id>\d+)/receipt', [
        'methods'             => 'POST',
        'permission_callback' => 'onyx_order_flow_is_logged_in',
        'callback'            => 'onyx_order_flow_upload_receipt',
    ]);

    register_rest_route('onyx/v1', '/orders/(?P<id>\d+)/receipt', [
        'methods'             => 'GET',
        'permission_callback' => 'onyx_order_flow_is_logged_in',
        'callback'            => 'onyx_order_flow_download_receipt',
    ]);

    // WooCommerce API-key authentication only applies to `wc/` and `wc-*`
    // namespaces, so this read-only store endpoint uses `wc-onyx/v1`.
    register_rest_route('wc-onyx/v1', '/payment-info', [
        'methods'             => 'GET',
        'permission_callback' => function () {
            return current_user_can('manage_woocommerce') || current_user_can('manage_options');
        },
        'callback'            => 'onyx_order_flow_payment_info',
    ]);
});
