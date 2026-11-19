import Link from "next/link";
import { ArrowUpRight } from "@phosphor-icons/react/ssr";

export default function NotFound() {
  return (
    <main className="shell not-found-page">
      <span className="eyebrow">خطای ۴۰۴ / ONYX SHOP</span>
      <h1>این فریم پیدا نشد.</h1>
      <p>ممکن است این محصول دیگر در کلکسیون موجود نباشد یا آدرس آن تغییر کرده باشد.</p>
      <Link className="button button-light" href="/">بازگشت به کلکسیون <ArrowUpRight size={18} weight="regular" aria-hidden="true" /></Link>
    </main>
  );
}
