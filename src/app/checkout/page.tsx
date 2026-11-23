import type { Metadata } from "next";
import CheckoutContent from "@/components/checkout/CheckoutContent";

export const metadata: Metadata = {
  title: "تسویه حساب",
  description: "تکمیل اطلاعات ارسال و ثبت سفارش.",
};

export default function CheckoutPage() {
  return <CheckoutContent />;
}
