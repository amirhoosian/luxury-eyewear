import type { Metadata } from "next";
import ResetPasswordForm from "@/components/auth/ResetPasswordForm";

export const metadata: Metadata = {
  title: "تعیین رمز جدید | ناوا",
};

export default function Page() {
  return <ResetPasswordForm />;
}
