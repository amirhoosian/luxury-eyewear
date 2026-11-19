import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./admin-extras.css";
import "./admin-theme.css";
import "./support.css";

export const metadata: Metadata = {
  title: "پنل مدیریت | ONYX SHOP",
  robots: { index: false, follow: false },
};

export default function AdminRouteLayout({ children }: { children: ReactNode }) {
  return <div className="admin-layout" dir="rtl">{children}</div>;
}
