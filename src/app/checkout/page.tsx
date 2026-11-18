import type { Metadata } from "next";
import CheckoutContent from "@/components/checkout/CheckoutContent";

export const metadata: Metadata = {
  title: "تسویه حساب | ONYX SHOP",
  description: "تکمیل اطلاعات ارسال و ثبت سفارش در فروشگاه ONYX SHOP.",
};

export default function CheckoutPage() {
  return <CheckoutContent />;
}
