import type { Metadata } from "next";
import { Suspense } from "react";
import ResetPasswordForm from "@/components/auth/ResetPasswordForm";

export const metadata: Metadata = {
  title: "تعیین رمز جدید | ONYX SHOP",
};

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<main className="auth-page shell" />}>
      <ResetPasswordForm />
    </Suspense>
  );
}
