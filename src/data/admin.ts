import { products, categoryLabels } from "@/data/products";
import { brandVideos, type BrandVideo } from "@/data/content";

export type AdminSection = "overview" | "products" | "categories" | "orders" | "customers" | "homepage" | "videos" | "messages" | "appearance" | "settings";

export type AdminCategory = { id: string; name: string; slug: string; productCount: number; isVisible: boolean };
export type AdminOrder = { id: string; customer: string; date: string; total: number; payment: "پرداخت شده" | "در انتظار"; fulfillment: "ارسال شده" | "در حال آماده‌سازی" | "در انتظار" };
export type AdminCustomer = { id: string; name: string; email: string; phone: string; orders: number; joined: string };
export type AdminMessage = { id: string; sender: string; email: string; subject: string; date: string; isRead: boolean; message: string };
export type AdminHeroSlide = { id: string; title: string; product: string; isVisible: boolean; order: number };

export type AdminSnapshot = {
  stats: { label: string; value: string; detail: string }[];
  activity: { title: string; detail: string; time: string }[];
  categories: AdminCategory[];
  orders: AdminOrder[];
  customers: AdminCustomer[];
  messages: AdminMessage[];
  heroSlides: AdminHeroSlide[];
  videos: BrandVideo[];
};

const demoData: AdminSnapshot = {
  stats: [
    { label: "محصولات فعال", value: "۲۴", detail: "+۳ این ماه" },
    { label: "سفارش‌های ماه", value: "۸۶", detail: "+۱۲٪ نسبت به ماه قبل" },
    { label: "در انتظار پردازش", value: "۱۲", detail: "نیازمند پیگیری" },
    { label: "مشتریان ثبت‌شده", value: "۱٬۲۸۴", detail: "+۸۴ نفر این ماه" },
    { label: "پیام‌های جدید", value: "۷", detail: "۳ پیام خوانده‌نشده" },
  ],
  activity: [
    { title: "سفارش #NVA-1042 ثبت شد", detail: "سارا احمدی / ۲ محصول", time: "۱۲ دقیقه قبل" },
    { title: "محصول «ماه شماره پنج» ویرایش شد", detail: "تغییر قیمت و موجودی", time: "۴۵ دقیقه قبل" },
    { title: "پیام جدید از نیما رستگار", detail: "موضوع: همکاری سازمانی", time: "۲ ساعت قبل" },
    { title: "اسلاید جدید به صفحه اصلی اضافه شد", detail: "کمپین پاییز / پیش‌نویس", time: "دیروز" },
  ],
  categories: [
    { id: "sunglasses", name: categoryLabels.sunglasses, slug: "sunglasses", productCount: 10, isVisible: true },
    { id: "optical", name: categoryLabels.optical, slug: "optical", productCount: 8, isVisible: true },
    { id: "limited", name: categoryLabels.limited, slug: "limited", productCount: 6, isVisible: true },
  ],
  orders: [
    { id: "NVA-1042", customer: "سارا احمدی", date: "۱۴۰۳/۰۸/۲۴", total: 25600000, payment: "پرداخت شده", fulfillment: "در حال آماده‌سازی" },
    { id: "NVA-1041", customer: "کیان مرادی", date: "۱۴۰۳/۰۸/۲۳", total: 14600000, payment: "پرداخت شده", fulfillment: "ارسال شده" },
    { id: "NVA-1040", customer: "نیلوفر شریفی", date: "۱۴۰۳/۰۸/۲۲", total: 19800000, payment: "در انتظار", fulfillment: "در انتظار" },
    { id: "NVA-1039", customer: "آرمان نادری", date: "۱۴۰۳/۰۸/۲۱", total: 10900000, payment: "پرداخت شده", fulfillment: "ارسال شده" },
  ],
  customers: [
    { id: "CUS-0184", name: "سارا احمدی", email: "sara@example.com", phone: "۰۹۱۲ ۴۵۶ ۷۸۹۰", orders: 4, joined: "۱۴۰۳/۰۵/۱۲" },
    { id: "CUS-0183", name: "کیان مرادی", email: "kian@example.com", phone: "۰۹۱۹ ۲۳۴ ۵۶۷۸", orders: 2, joined: "۱۴۰۳/۰۶/۰۴" },
    { id: "CUS-0182", name: "نیلوفر شریفی", email: "niloufar@example.com", phone: "۰۹۳۵ ۷۸۹ ۱۲۳۴", orders: 1, joined: "۱۴۰۳/۰۷/۱۹" },
  ],
  messages: [
    { id: "MSG-021", sender: "نیما رستگار", email: "nima@example.com", subject: "همکاری سازمانی", date: "امروز، ۱۰:۴۰", isRead: false, message: "سلام، برای تهیه فریم‌های سازمانی علاقه‌مند به دریافت کاتالوگ و شرایط همکاری هستیم." },
    { id: "MSG-020", sender: "مریم رضایی", email: "maryam@example.com", subject: "پیگیری سفارش", date: "دیروز، ۱۶:۲۰", isRead: true, message: "سلام، می‌خواستم وضعیت سفارش NVA-1038 را پیگیری کنم." },
  ],
  heroSlides: [
    { id: "slide-01", title: "جزئیاتی که نگاه را عوض می‌کنند", product: products[0].name, isVisible: true, order: 1 },
    { id: "slide-02", title: "شفافیت، در فرم روزمره", product: products[1].name, isVisible: true, order: 2 },
    { id: "slide-03", title: "نسخه‌ای محدود برای شب‌های آرام", product: products[4].name, isVisible: true, order: 3 },
  ],
  videos: brandVideos,
};

export type AdminRepository = { getSnapshot: () => AdminSnapshot };
export const adminRepository: AdminRepository = { getSnapshot: () => demoData };
