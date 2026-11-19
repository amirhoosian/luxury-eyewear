import type { Product, ProductCategory } from "@/types";

export const categoryLabels: Record<string, string> = {
  aviator: "خلبانی",
  wayfarer: "ویفرر",
  round: "گرد",
  "cat-eye": "گربه‌ای",
  oversized: "اورسایز",
  square: "مربع",
  rectangle: "مستطیل",
  sport: "ورزشی",
  shield: "شیلد",
};

export const products: Product[] = [
  {
    id: "sahand-01",
    name: "سهند مشکی",
    slug: "sahand-black",
    price: 12800000,
    images: [
      "https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=1200&q=85",
      "https://images.unsplash.com/photo-1577803645773-f96470509666?auto=format&fit=crop&w=1200&q=85",
    ],
    category: "aviator",
    categoryLabel: categoryLabels["sunglasses"],
    description:
      "فریمی معماری‌شده با خطوطی آرام و شیشه‌های دودی؛ برای روزهایی که جزئیات، حرف اول را می‌زنند.",
    basePrice: 12800000,
    onSale: false,
    specifications: [],
    inStock: true,
    stockQuantity: 10,
    availableColors: [
      { name: "مشکی عمیق", value: "#111111" },
      { name: "کهربایی", value: "#87654a" },
    ],
    brand: "ناوا",
    brandSlug: null,
    isFeatured: true
  },
  {
    id: "baran-02",
    name: "باران شفاف",
    slug: "baran-clear",
    price: 10900000,
    images: [
      "https://images.unsplash.com/photo-1574258495973-f010dfbb5371?auto=format&fit=crop&w=1200&q=85",
      "https://images.unsplash.com/photo-1508296695146-257a814070b4?auto=format&fit=crop&w=1200&q=85",
    ],
    category: "wayfarer",
    categoryLabel: categoryLabels["optical"],
    description:
      "سیلوئت شفاف و سبک باران، تعادلی میان نگاه روزمره و زبان طراحی معاصر است.",
    basePrice: 10900000,
    onSale: false,
    specifications: [],
    inStock: true,
    stockQuantity: 10,
    availableColors: [
      { name: "شفاف", value: "#d8d4cb" },
      { name: "دودی", value: "#6e6c68" },
    ],
    brand: "استودیو ناوا",
    brandSlug: null,
    isFeatured: false
  },
  {
    id: "darya-03",
    name: "دریا نقره‌ای",
    slug: "darya-silver",
    price: 14600000,
    images: [
      "https://images.unsplash.com/photo-1516975080664-ed2fc6a32937?auto=format&fit=crop&w=1200&q=85",
      "https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=1200&q=85",
    ],
    category: "aviator",
    categoryLabel: categoryLabels["sunglasses"],
    description:
      "دریا با پل فلزی ظریف و فرم کشیده، ترجمانی مینیمال از نور و حرکت است.",
    basePrice: 14600000,
    onSale: false,
    specifications: [],
    inStock: true,
    stockQuantity: 10,
    availableColors: [
      { name: "نقره‌ای", value: "#a9adb0" },
      { name: "طلایی مات", value: "#b1a083" },
    ],
    brand: "ناوا",
    brandSlug: null,
    isFeatured: true
  },
  {
    id: "arvand-04",
    name: "اروند خاکستری",
    slug: "arvand-grey",
    price: 11500000,
    images: [
      "https://images.unsplash.com/photo-1508296695146-257a814070b4?auto=format&fit=crop&w=1200&q=85",
      "https://images.unsplash.com/photo-1574258495973-f010dfbb5371?auto=format&fit=crop&w=1200&q=85",
    ],
    category: "wayfarer",
    categoryLabel: categoryLabels["optical"],
    description:
      "اروند، فریمی با حجم کنترل‌شده و پل نرم برای استفاده طولانی و بی‌وقفه.",
    basePrice: 11500000,
    onSale: false,
    specifications: [],
    inStock: true,
    stockQuantity: 10,
    availableColors: [
      { name: "خاکستری سنگی", value: "#696b69" },
      { name: "مشکی", value: "#161616" },
    ],
    brand: "استودیو ناوا",
    brandSlug: null,
    isFeatured: false
  },
  {
    id: "mah-05",
    name: "ماه شماره پنج",
    slug: "mah-number-five",
    price: 19800000,
    images: [
      "https://images.unsplash.com/photo-1577803645773-f96470509666?auto=format&fit=crop&w=1200&q=85",
      "https://images.unsplash.com/photo-1516975080664-ed2fc6a32937?auto=format&fit=crop&w=1200&q=85",
    ],
    category: "round",
    categoryLabel: categoryLabels["limited"],
    description:
      "نسخه‌ای محدود با عدسی‌های مه‌آلود و فرمی که از سکوت شب الهام گرفته است.",
    basePrice: 19800000,
    onSale: false,
    specifications: [],
    inStock: true,
    stockQuantity: 10,
    availableColors: [
      { name: "دودی مه‌آلود", value: "#474849" },
      { name: "قهوه‌ای شب", value: "#453932" },
    ],
    brand: "ماه",
    brandSlug: null,
    isFeatured: true
  },
  {
    id: "nava-06",
    name: "نوا خاکی",
    slug: "nava-earth",
    price: 13200000,
    images: [
      "https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=1200&q=85",
      "https://images.unsplash.com/photo-1574258495973-f010dfbb5371?auto=format&fit=crop&w=1200&q=85",
    ],
    category: "round",
    categoryLabel: categoryLabels["limited"],
    description:
      "نوا با رنگ خاکی گرم و گوشه‌های نرم، امضایی آرام برای مجموعه‌ای بی‌زمان است.",
    basePrice: 13200000,
    onSale: false,
    specifications: [],
    inStock: true,
    stockQuantity: 10,
    availableColors: [
      { name: "خاکی", value: "#9a806b" },
      { name: "زیتونی تیره", value: "#4e5143" },
    ],
    brand: "ماه",
    brandSlug: null,
    isFeatured: false
  },
];

export function getProductBySlug(slug: string): Product | undefined {
  return products.find((product) => product.slug === slug);
}

export function filterProductsByCategory(category: ProductCategory | "all"): Product[] {
  return category === "all" ? products : products.filter((product) => product.category === category);
}
