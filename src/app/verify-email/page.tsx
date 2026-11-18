import type { Metadata } from "next";
import VerifyEmailPanel from "@/components/auth/VerifyEmailPanel";

export const metadata: Metadata = {
  title: "تأیید ایمیل | ONYX SHOP",
};

export default function Page() {
  return <VerifyEmailPanel />;
}
