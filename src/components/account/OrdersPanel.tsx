import Link from "next/link";
import { demoOrders, orderStatusLabels } from "@/data/orders";
import { formatPrice, toPersianDigits } from "@/utils/format";

export default function OrdersPanel() {
  if (demoOrders.length === 0) {
    return (
      <section className="account-panel" aria-label="سفارش‌ها">
        <h2>سفارش‌ها</h2>
        <p className="muted-note">هنوز سفارشی ثبت نشده است.</p>
      </section>
    );
  }

  return (
    <section className="account-panel" aria-label="سفارش‌ها">
      <h2>سفارش‌ها</h2>
      <div className="orders-list">
        {demoOrders.map((order) => (
          <article className="order-card" key={order.id}>
            <div className="order-topline">
              <strong>{order.id}</strong>
              <span className={`order-status status-${order.status}`}>{orderStatusLabels[order.status]}</span>
            </div>
            <time>{order.createdAt}</time>
            <ul className="order-items">
              {order.items.map((item) => (
                <li key={`${order.id}-${item.productSlug}-${item.colorName}`}>
                  <Link href={`/product/${item.productSlug}`}>{item.productName}</Link>
                  <span>{item.colorName} × {toPersianDigits(item.quantity)}</span>
                  <strong>{formatPrice(item.price)}</strong>
                </li>
              ))}
            </ul>
            <div className="order-total"><span>مبلغ کل</span><strong>{formatPrice(order.total)}</strong></div>
          </article>
        ))}
      </div>
      <p className="demo-note">سفارش‌های نمایشی؛ در فاز Directus به سفارش‌های واقعی حساب شما متصل می‌شود.</p>
    </section>
  );
}
