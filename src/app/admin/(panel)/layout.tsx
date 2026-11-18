import { Suspense, type ReactNode } from "react";
import { redirect } from "next/navigation";
import AdminShell from "@/components/admin/AdminShell";
import { AdminSessionProvider, AdminToastProvider } from "@/components/admin/ui";
import { getAdminAccess } from "@/lib/admin/session";
import { isWooCommerce } from "@/lib/woocommerce/env";
import { getWooAdminAccess } from "@/lib/woocommerce/admin/guard";

/**
 * چیدمان پنل مدیریت: نقش کاربر اینجا و در هر درخواست API به‌صورت سمت سرور
 * بررسی می‌شود. خواندن نشست (cookies) باید داخل مرز Suspense بماند
 * (نیازمندی cacheComponents)؛ تا آماده شدن نقش، جای‌نگه‌دار نمایش داده می‌شود.
 */
export default function AdminPanelLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<AdminPanelFallback />}>
      <AdminGate>{children}</AdminGate>
    </Suspense>
  );
}

type AdminSession = { name: string; email: string; role: "owner" | "manager" };
type AdminGateResult = { state: "admin"; session: AdminSession } | { state: "authenticated" | "guest" };

/**
 * Resolve the admin session for the active backend.
 *
 * WooCommerce: the `onyx_at` JWT identifies the WordPress user; the WordPress
 * `administrator` (SUPER_ADMIN) or `onyx_manager` role grants access.
 * Directus: the existing policy-based Directus check is preserved.
 *
 * This runs inside a Server Component; it must not perform cookie deletion.
 */
async function resolveAdminGate(): Promise<AdminGateResult> {
  if (isWooCommerce()) {
    const access = await getWooAdminAccess();
    if (access.state !== "admin") return { state: access.state };
    return {
      state: "admin",
      session: {
        name: access.context.name,
        email: access.context.email,
        role: access.context.role === "super_admin" ? "owner" : "manager",
      },
    };
  }

  const access = await getAdminAccess();
  if (access.state !== "admin") return { state: access.state };
  return {
    state: "admin",
    session: {
      name: access.context.name,
      email: access.context.email,
      role: access.context.role,
    },
  };
}

async function AdminGate({ children }: { children: ReactNode }) {
  const result = await resolveAdminGate();
  if (result.state !== "admin") {
    redirect(result.state === "authenticated" ? "/admin/login?denied=1" : "/admin/login");
  }
  const session = result.session;
  return (
    <AdminToastProvider>
      <AdminSessionProvider session={session}>
        <AdminShell session={session}>{children}</AdminShell>
      </AdminSessionProvider>
    </AdminToastProvider>
  );
}

function AdminPanelFallback() {
  return (
    <div className="admin-app">
      <div className="admin-state" role="status">
        <span className="admin-state-spinner" aria-hidden="true" />
        <p>در حال بررسی دسترسی…</p>
      </div>
    </div>
  );
}
