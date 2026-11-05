import type { Order } from "@/types";

// نمونه داده‌های نمایشی برای رابط تاریخچه سفارش‌ها؛ جایگزین آن در فاز Directus داده‌های واقعی می‌شود.
export const demoOrders: Order[] = [
  {
    id: "NVA-1042",
    items: [
      { productName: "سهند مشکی", productSlug: "sahand-black", colorName: "مشکی عمیق", quantity: 1, price: 12800000 },
      { productName: "دریا نقره‌ای", productSlug: "darya-silver", colorName: "نقره‌ای", quantity: 1, price: 14600000 },
    ],
    total: 27400000,
    status: "processing",
    createdAt: "۱۴۰۳/۰۸/۲۴",
  },
  {
    id: "NVA-1036",
    items: [
      { productName: "باران شفاف", productSlug: "baran-clear", colorName: "شفاف", quantity: 1, price: 10900000 },
    ],
    total: 10900000,
    status: "shipped",
    createdAt: "۱۴۰۳/۰۸/۱۴",
  },
  {
    id: "NVA-1018",
    items: [
      { productName: "ماه شماره پنج", productSlug: "mah-number-five", colorName: "دودی مه‌آلود", quantity: 1, price: 19800000 },
    ],
    total: 19800000,
    status: "delivered",
    createdAt: "۱۴۰۳/۰۷/۰۲",
  },
];

export const orderStatusLabels: Record<Order["status"], string> = {
  pending: "در انتظار پرداخت",
  processing: "در حال آماده‌سازی",
  shipped: "ارسال شده",
  delivered: "تحویل شده",
  cancelled: "لغو شده",
};
