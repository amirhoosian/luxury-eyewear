import Link from "next/link";

export default function NotFound() {
  return (
    <main className="shell not-found-page">
      <span className="eyebrow">خطای ۴۰۴ / ناوا</span>
      <h1>این فریم پیدا نشد.</h1>
      <p>ممکن است این محصول دیگر در کلکسیون موجود نباشد یا آدرس آن تغییر کرده باشد.</p>
      <Link className="button button-light" href="/">بازگشت به کلکسیون <span>↗</span></Link>
    </main>
  );
}
