import type { Metadata } from "next";
import CheckoutContent from "@/components/checkout/CheckoutContent";

export const metadata: Metadata = {
  title: "تسویه حساب | ناوا",
  description: "تکمیل اطلاعات ارسال و ثبت سفارش در فروشگاه ناوا.",
};

export default function CheckoutPage() {
  return <CheckoutContent />;
}
