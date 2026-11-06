import { Suspense, type ReactNode } from "react";
import { redirect } from "next/navigation";
import AdminShell from "@/components/admin/AdminShell";
import { AdminSessionProvider, AdminToastProvider } from "@/components/admin/ui";
import { getAdminAccess } from "@/lib/admin/session";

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

async function AdminGate({ children }: { children: ReactNode }) {
  const access = await getAdminAccess();
  if (access.state !== "admin") {
    redirect(access.state === "authenticated" ? "/admin/login?denied=1" : "/admin/login");
  }
  const { context } = access;
  const session = { name: context.name, email: context.email, role: context.role };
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
