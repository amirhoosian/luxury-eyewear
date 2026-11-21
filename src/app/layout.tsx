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
import "./cinematic.css";
import "./support.css";
import "./home-extras.css";
import "./product-card.css";
import "./catalog-extras.css";
import "./product-gallery.css";
import "./cart-extras.css";
import "./visual-redesign.css";
import "./luxury.css";
import "./hero-lifestyle.css";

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
  manifest: "/site.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: brand.name,
  },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/icon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/icon-16.png", sizes: "16x16", type: "image/png" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
    other: [{ rel: "manifest", url: "/site.webmanifest" }],
  },
  openGraph: {
    title: brand.title,
    description: brand.description,
    siteName: brand.name,
    type: "website",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fa" dir="rtl" className={vazirmatn.variable} data-scroll-behavior="smooth">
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
