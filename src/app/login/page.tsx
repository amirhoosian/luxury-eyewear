import type { Metadata } from "next";
import LoginForm from "@/components/auth/LoginForm";

export const metadata: Metadata = {
  title: "ورود | ONYX SHOP",
};

export default function Page() {
  return <LoginForm />;
}
