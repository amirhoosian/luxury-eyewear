import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";
import AccountShell from "@/components/account/AccountShell";

export const metadata: Metadata = {
  title: "حساب کاربری | ONYX SHOP",
};

export default function AccountLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense
      fallback={
        <main className="account-page shell">
          <p className="form-message" role="status">در حال بارگذاری حساب کاربری…</p>
        </main>
      }
    >
      <AccountShell>{children}</AccountShell>
    </Suspense>
  );
}
