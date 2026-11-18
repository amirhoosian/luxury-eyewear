import type { Metadata } from "next";
import ForgotPasswordForm from "@/components/auth/ForgotPasswordForm";

export const metadata: Metadata = {
  title: "بازیابی رمز عبور | ONYX SHOP",
};

export default function Page() {
  return <ForgotPasswordForm />;
}
