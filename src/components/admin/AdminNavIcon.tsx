import {
  Browser,
  EnvelopeSimple,
  GearSix,
  House,
  PaintBrush,
  ShoppingBagOpen,
  SquaresFour,
  Tag,
  UsersThree,
  VideoCamera,
  type IconProps,
} from "@phosphor-icons/react";
import type { ComponentType } from "react";

export type AdminNavIconName = "overview" | "products" | "categories" | "orders" | "customers" | "homepage" | "videos" | "messages" | "appearance" | "settings";

const icons: Record<AdminNavIconName, ComponentType<IconProps>> = {
  overview: House,
  products: SquaresFour,
  categories: Tag,
  orders: ShoppingBagOpen,
  customers: UsersThree,
  homepage: Browser,
  videos: VideoCamera,
  messages: EnvelopeSimple,
  appearance: PaintBrush,
  settings: GearSix,
};

export default function AdminNavIcon({ name }: { name: AdminNavIconName }) {
  const Icon = icons[name];
  return <Icon size={18} weight="regular" aria-hidden="true" />;
}
