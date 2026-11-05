import type { Metadata } from "next";
import CartPageContent from "@/components/cart/CartPageContent";

export const metadata: Metadata = {
  title: "سبد خرید | ناوا",
  description: "سبد خرید شما در فروشگاه ناوا.",
};

export default function CartPage() {
  return <CartPageContent />;
}
