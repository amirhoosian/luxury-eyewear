import type { Metadata } from "next";
import SettingsPanel from "@/components/account/SettingsPanel";

export const metadata: Metadata = {
  title: "تنظیمات حساب",
};

export default function AccountSettingsPage() {
  return <SettingsPanel />;
}
