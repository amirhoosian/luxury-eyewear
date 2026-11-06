import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "پنل مدیریت | ناوا",
  robots: { index: false, follow: false },
};

export default function AdminRouteLayout({ children }: { children: ReactNode }) {
  return <div className="admin-layout" dir="rtl">{children}</div>;
}
