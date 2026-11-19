<?php
/**
 * Plugin Name: ONYX Owner Bootstrap
 * Description: Idempotently provisions the single ONYX SUPER_ADMIN owner account
 *              from environment variables and guarantees the owner cannot be
 *              demoted, deleted, or locked out by any other administrator.
 * Version: 1.0.0
 * Requires PHP: 8.0
 *
 * ENVIRONMENT (set in wp-config.php via WORDPRESS_CONFIG_EXTRA or real env):
 *   ONYX_OWNER_EMAIL      (required) owner email
 *   ONYX_OWNER_USERNAME   (required) owner login username
 *   ONYX_OWNER_PASSWORD   (required) owner password
 *   ONYX_OWNER_FIRST_NAME (optional)
 *   ONYX_OWNER_LAST_NAME  (optional)
 *
 * BEHAVIOUR
 * - On `init` (once), if an owner account with ONYX_OWNER_EMAIL does not exist,
 *   it is created with the `administrator` role (our SUPER_ADMIN).
 * - If it exists, the role is *ensured* to include administrator, but the
 *   password is never overwritten on subsequent boots (idempotent, non-
 *   destructive).
 * - A guard prevents any user other than the owner from removing the
 *   administrator role from the owner, deleting the owner, or resetting the
 *   owner's password.
 *
 * This never creates a generic "admin" demo account.
 */

if (!defined('ABSPATH')) {
    exit;
}

const ONYX_OWNER_ROLE = 'administrator';

function onyx_owner_email(): ?string {
    // Prefer explicit constants (injected via wp-config), fall back to env.
    $email = defined('ONYX_OWNER_EMAIL') && ONYX_OWNER_EMAIL ? ONYX_OWNER_EMAIL : getenv('ONYX_OWNER_EMAIL');
    return $email ? strtolower(trim($email)) : null;
}

function onyx_owner_username(): ?string {
    $username = defined('ONYX_OWNER_USERNAME') && ONYX_OWNER_USERNAME ? ONYX_OWNER_USERNAME : getenv('ONYX_OWNER_USERNAME');
    return $username ? trim($username) : null;
}

function onyx_owner_password(): ?string {
    $password = defined('ONYX_OWNER_PASSWORD') && ONYX_OWNER_PASSWORD ? ONYX_OWNER_PASSWORD : getenv('ONYX_OWNER_PASSWORD');
    return $password ? $password : null;
}

function onyx_find_owner(): ?WP_User {
    $email = onyx_owner_email();
    if (!$email) {
        return null;
    }
    $user = get_user_by('email', $email);
    return $user instanceof WP_User ? $user : null;
}

/**
 * Provision the owner on first load. Idempotent.
 */
function onyx_provision_owner(): void {
    // Fast path: once provisioned, only ensure role integrity (cheap).
    if (get_option('onyx_owner_provisioned') === 'done') {
        onyx_ensure_owner_role();
        return;
    }

    $email = onyx_owner_email();
    $username = onyx_owner_username();
    $password = onyx_owner_password();

    if (!$email || !$username || !$password) {
        // Not configured yet; nothing to do. Never create a demo admin.
        return;
    }

    $existing = onyx_find_owner();
    if ($existing) {
        onyx_ensure_owner_role();
        update_option('onyx_owner_provisioned', 'done', false);
        return;
    }

    // Create the owner with the administrator (SUPER_ADMIN) role.
    $user_id = wp_create_user($username, $password, $email);
    if (is_wp_error($user_id)) {
        // If username conflicts but email is free, retry with email as login.
        $retry = wp_create_user($email, $password, $email);
        if (is_wp_error($retry)) {
            error_log('[onyx-owner] Failed to create owner: ' . $retry->get_error_message());
            return;
        }
        $user_id = $retry;
    }

    $user = new WP_User($user_id);
    $user->set_role(ONYX_OWNER_ROLE);

    $first = defined('ONYX_OWNER_FIRST_NAME') && ONYX_OWNER_FIRST_NAME ? ONYX_OWNER_FIRST_NAME : getenv('ONYX_OWNER_FIRST_NAME');
    $last = defined('ONYX_OWNER_LAST_NAME') && ONYX_OWNER_LAST_NAME ? ONYX_OWNER_LAST_NAME : getenv('ONYX_OWNER_LAST_NAME');
    wp_update_user([
        'ID' => $user_id,
        'first_name' => $first ? sanitize_text_field($first) : '',
        'last_name' => $last ? sanitize_text_field($last) : '',
        'display_name' => trim(($first ? $first . ' ' : '') . ($last ?? '')) ?: $username,
    ]);

    update_option('onyx_owner_provisioned', 'done', false);
}

function onyx_ensure_owner_role(): void {
    $owner = onyx_find_owner();
    if (!$owner) {
        return;
    }
    if (!in_array(ONYX_OWNER_ROLE, (array) $owner->roles, true)) {
        $owner->set_role(ONYX_OWNER_ROLE);
    }
}

/**
 * Protect the owner from demotion/deletion by others.
 */
add_filter('map_meta_cap', function ($caps, $cap, $user_id, $args) {
    if (!in_array($cap, ['promote_user', 'remove_user', 'delete_user', 'edit_user'], true)) {
        return $caps;
    }
    $target_id = isset($args[0]) ? (int) $args[0] : 0;
    if ($target_id <= 0) {
        return $caps;
    }
    $owner = onyx_find_owner();
    if (!$owner || $owner->ID !== $target_id) {
        return $caps;
    }
    // The owner may act on themselves; nobody else may demote/delete the owner.
    if ((int) $user_id === $target_id) {
        return $caps;
    }
    // Deny role removal / deletion / password reset of the owner by others.
    $caps[] = 'do_not_allow';
    return $caps;
}, 10, 4);

// Prevent admin-initiated password change of the owner by other admins is
// enforced via the map_meta_cap guard above (edit_user on the owner is denied
// for non-owner actors).

// Run provisioning early so the owner exists before admin bootstrap completes.
add_action('init', 'onyx_provision_owner', 1);