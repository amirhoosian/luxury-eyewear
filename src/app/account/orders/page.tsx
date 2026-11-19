import type { Metadata } from "next";
import OrdersPanel from "@/components/account/OrdersPanel";

export const metadata: Metadata = {
  title: "سفارش‌های من | ONYX SHOP",
};

export default function AccountOrdersPage() {
  return <OrdersPanel />;
}
