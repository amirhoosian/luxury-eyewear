import type { Metadata } from "next";
import SettingsPanel from "@/components/account/SettingsPanel";

export const metadata: Metadata = {
  title: "تنظیمات حساب | ONYX SHOP",
};

export default function AccountSettingsPage() {
  return <SettingsPanel />;
}
