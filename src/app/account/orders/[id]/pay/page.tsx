import type { Metadata } from "next";
import OrderPaymentPanel from "@/components/account/OrderPaymentPanel";

export const metadata: Metadata = {
  title: "پرداخت سفارش | ONYX SHOP",
  robots: { index: false, follow: false },
};

export default async function OrderPaymentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <OrderPaymentPanel orderId={id} />;
}