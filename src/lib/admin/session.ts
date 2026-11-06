import "server-only";
import { directusRequest } from "@/lib/directus/server";
import { getAccessToken } from "@/lib/directus/session";

/**
 * تشخیص نقش مدیر به‌صورت کاملاً سمت سرور.
 * الگو از اکستنشن eyewear-commerce کپی شده است (requireStaff):
 * سیاست‌های متصل به «کاربر یا نقش» خوانده می‌شوند؛ admin_access یعنی مالک و
 * سیاست «Eyewear Store Manager» یعنی مدیر فروشگاه. هیچ داده‌ای از مرورگر
 * قابل اعتماد نیست.
 *
 * نکتهٔ Directus 11 (بررسی‌شده روی نمونهٔ واقعی): مدیر فروشگاه اجازهٔ خواندن
 * directus_access را ندارد (۴۰۳)، اما نام نقش خود را از /users/me می‌خواند؛
 * بنابراین در خطای ۴۰۳ به نام نقشِ خوانده‌شده از سرور برمی‌گردیم.
 */

export const MANAGER_POLICY_NAME = "Eyewear Store Manager";

export type AdminRole = "owner" | "manager";

export type AdminContext = {
  role: AdminRole;
  token: string;
  userId: string;
  email: string;
  name: string;
};

export type AdminAccessResult =
  | { state: "admin"; context: AdminContext }
  | { state: "authenticated" }
  | { state: "guest" };

type MeResponse = {
  data: {
    id: string;
    email: string;
    first_name: string | null;
    last_name: string | null;
    role: { id: string; name: string } | null;
  } | null;
};

type AccessResponse = {
  data: { policy: { name: string; admin_access: boolean | null } | null }[] | null;
};

export async function getAdminAccess(): Promise<AdminAccessResult> {
  const token = await getAccessToken();
  if (!token) return { state: "guest" };

  let me: MeResponse["data"] = null;
  try {
    const response = await directusRequest<MeResponse>("/users/me?fields=id,email,first_name,last_name,role.id,role.name", {
      token,
      revalidate: 0,
    });
    me = response.data;
  } catch {
    return { state: "guest" };
  }
  if (!me) return { state: "guest" };

  let role: AdminRole | null = null;
  if (me.role) {
    try {
      // الگوی اکستنشن: سیاست‌های متصل به کاربر یا نقش.
      const access = await directusRequest<AccessResponse>(
        `/access?filter[_or][0][user][_eq]=${me.id}&filter[_or][1][role][_eq]=${me.role.id}&fields=policy.name,policy.admin_access`,
        { token, revalidate: 0 },
      );
      const policies = (access.data ?? []).map((row) => row.policy).filter((policy) => policy !== null);
      if (policies.some((policy) => policy.admin_access === true)) role = "owner";
      else if (policies.some((policy) => policy.name === MANAGER_POLICY_NAME)) role = "manager";
    } catch {
      // مدیر فروشگاه اجازهٔ خواندن directus_access ندارد؛ خطا طبیعی است.
    }
  }
  if (!role && me.role?.name === MANAGER_POLICY_NAME) role = "manager";

  if (!role) return { state: "authenticated" };
  const name = [me.first_name, me.last_name].filter(Boolean).join(" ");
  return {
    state: "admin",
    context: {
      role,
      token,
      userId: me.id,
      email: me.email,
      name: name || me.email,
    },
  };
}

export async function getAdminContext(): Promise<AdminContext | null> {
  const access = await getAdminAccess();
  return access.state === "admin" ? access.context : null;
}
