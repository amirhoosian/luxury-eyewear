import type { Metadata } from "next";
import { Vazirmatn } from "next/font/google";
import SiteShell from "@/components/SiteShell";
import { AppearanceProvider } from "@/context/AppearanceContext";
import { CartProvider } from "@/context/CartContext";
import { DemoAuthProvider } from "@/context/DemoAuthContext";
import { FavoritesProvider } from "@/context/FavoritesContext";
import "./globals.css";

const vazirmatn = Vazirmatn({
  variable: "--font-vazirmatn",
  subsets: ["arabic", "latin"],
});

export const metadata: Metadata = {
  title: "ناوا | عینک‌های لوکس با طراحی مدرن",
  description: "فریم‌های منتخب آفتابی، طبی و محدود؛ ساخته‌شده برای نگاه‌های متمایز.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fa" dir="rtl" className={vazirmatn.variable}>
      <body>
        <AppearanceProvider>
          <DemoAuthProvider>
            <FavoritesProvider>
              <CartProvider>
                <SiteShell>{children}</SiteShell>
              </CartProvider>
            </FavoritesProvider>
          </DemoAuthProvider>
        </AppearanceProvider>
      </body>
    </html>
  );
}
