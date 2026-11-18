import type { Metadata } from "next";
import CartPageContent from "@/components/cart/CartPageContent";

export const metadata: Metadata = {
  title: "سبد خرید | ONYX SHOP",
  description: "سبد خرید شما در فروشگاه ONYX SHOP.",
};

export default function CartPage() {
  return <CartPageContent />;
}
