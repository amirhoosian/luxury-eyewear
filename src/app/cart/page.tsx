import type { Metadata } from "next";
import CartPageContent from "@/components/cart/CartPageContent";

export const metadata: Metadata = {
  title: "سبد خرید",
  description: "سبد خرید شما.",
};

export default function CartPage() {
  return <CartPageContent />;
}
