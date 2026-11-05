"use client";

import { usePathname } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import CartDrawer from "@/components/CartDrawer";
import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";

function ShellChrome({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  if (pathname.startsWith("/admin")) return <>{children}</>;
  return (
    <>
      <Navbar />
      <div className="page-content">{children}</div>
      <Footer />
      <CartDrawer />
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
