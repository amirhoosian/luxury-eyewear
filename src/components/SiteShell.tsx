"use client";

import { usePathname } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import CartDrawer from "@/components/CartDrawer";
import CartActionToast from "@/components/cart/CartActionToast";
import AnnouncementBar from "@/components/AnnouncementBar";
import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";
import SupportChat from "@/components/support/SupportChat";

function ShellChrome({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  if (pathname.startsWith("/admin")) return <>{children}</>;
  const isHome = pathname === "/";
  return (
    <>
      <Navbar />
      <AnnouncementBar />
      <div className={`page-content${isHome ? " page-content--home" : ""}`}>{children}</div>
      <Footer />
      <CartDrawer />
      <CartActionToast />
      <SupportChat />
    </>
  );
}

export default function SiteShell({ children }: { children: ReactNode }) {
  return (
    /* در پیش‌رندر مسیرهای داینامیک، خود محتوا به‌عنوان جای‌نگه‌دار رندر می‌شود. */
    <Suspense fallback={<>{children}</>}>
      <ShellChrome>{children}</ShellChrome>
    </Suspense>
  );
}
