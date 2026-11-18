import type { Metadata } from "next";
import { Suspense } from "react";
import TryOnStudio from "@/components/tryon/TryOnStudio";

export const metadata: Metadata = {
  title: "تست مجازی | ONYX SHOP",
  description: "پیش‌نمایش نمایشی فریم‌ها روی تصویر شما؛ نسخه هوشمند در حال توسعه است.",
};

export default function TryOnPage() {
  return (
    <main className="tryon-page shell">
      <header className="page-heading">
        <span className="eyebrow">در حال توسعه</span>
        <h1>تست مجازی <em>فریم‌ها</em></h1>
        <p>با دوربین یا یک عکس، پیش‌نمایش نمایشی فریم را ببینید.</p>
      </header>
      <Suspense fallback={<p className="form-message" role="status">در حال بارگذاری تست مجازی…</p>}>
        <TryOnStudio />
      </Suspense>
    </main>
  );
}
