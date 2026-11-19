import type { Metadata } from "next";
import { Vazirmatn } from "next/font/google";
import SiteShell from "@/components/SiteShell";
import { AppearanceProvider } from "@/context/AppearanceContext";
import { CartProvider } from "@/context/CartContext";
import { SessionProvider } from "@/context/SessionContext";
import { FavoritesProvider } from "@/context/FavoritesContext";
import { brand } from "@/lib/brand";
import "./globals.css";
import "./announcement.css";
import "./storefront.css";
import "./hero.css";

const vazirmatn = Vazirmatn({
  variable: "--font-vazirmatn",
  subsets: ["arabic", "latin"],
});

export const metadata: Metadata = {
  title: {
    default: brand.title,
    template: `%s | ${brand.name}`,
  },
  description: brand.description,
  applicationName: brand.name,
  icons: { icon: "/onyx-mark.svg", apple: "/onyx-mark.svg" },
  openGraph: {
    title: brand.title,
    description: brand.description,
    siteName: brand.name,
    type: "website",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fa" dir="rtl" className={vazirmatn.variable}>
      <body>
        <AppearanceProvider>
          <SessionProvider>
            <FavoritesProvider>
              <CartProvider>
                <SiteShell>{children}</SiteShell>
              </CartProvider>
            </FavoritesProvider>
          </SessionProvider>
        </AppearanceProvider>
      </body>
    </html>
  );
}
