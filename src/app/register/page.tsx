import type { Metadata } from "next";
import RegisterForm from "@/components/auth/RegisterForm";

export const metadata: Metadata = {
  title: "ثبت‌نام | ناوا",
};

export default function Page() {
  return <RegisterForm />;
}
