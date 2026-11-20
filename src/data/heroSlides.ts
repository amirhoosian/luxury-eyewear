/**
 * ONYX SHOP — homepage hero campaign content.
 *
 * The `src` values in `visuals` point at the final premium campaign cutouts in
 * `public/images/hero/`. The slider only reads this file; no layout changes are
 * required when the images are swapped. Keep the same 1200×744 (approx. 1.61:1)
 * transparent WebP ratio so the showroom composition keeps its balance.
 */

export type HeroCta = {
  label: string;
  href: string;
};

export type HeroVisual = {
  id: string;
  /** Public URL of a transparent-background cutout (WebP/PNG). */
  src: string;
  alt: string;
  /** Intrinsic dimensions used by next/image to reserve the correct space. */
  width: number;
  height: number;
  /** Placement inside the showroom stage, in percentages of the stage box. */
  left: string;
  top: string;
  /** Width of the cutout, as a percentage of the stage width. */
  size: string;
  /** Slight rotation, in degrees. */
  rotate: number;
  z: number;
  /** Lead visual of a slide. Only the first slide's lead is fetched at high priority. */
  priority?: boolean;
};

export type HeroSlideData = {
  id: string;
  /** Small collection / campaign label shown above the headline. */
  label: string;
  title: string;
  /** The italic, accent-coloured part of the headline. */
  titleAccent: string;
  description: string;
  primaryCta: HeroCta;
  secondaryCta?: HeroCta;
  /** Small caption inside the product window. */
  visualLabel: string;
  /** Number shown in the slide counter / window caption. */
  indexLabel: string;
  visuals: HeroVisual[];
};

const IMAGE_WIDTH = 1200;
const IMAGE_HEIGHT = 744;

function visual(
  id: string,
  file: string,
  alt: string,
  placement: Pick<HeroVisual, "left" | "top" | "size" | "rotate" | "z"> & { priority?: boolean },
): HeroVisual {
  return {
    id,
    src: `/images/hero/${file}.webp`,
    alt,
    width: IMAGE_WIDTH,
    height: IMAGE_HEIGHT,
    ...placement,
  };
}

export const heroSlides: HeroSlideData[] = [
  {
    id: "campaign-collection",
    label: "ONYX SHOP / مجموعه آفتابی",
    title: "فریم‌هایی برای",
    titleAccent: "نگاه‌های متمایز",
    description:
      "کلکسیون آفتابی ONYX؛ فرم‌های معماری، عدسی‌های دودی و جزئیاتی که در نور، معنا پیدا می‌کنند.",
    primaryCta: { label: "مشاهده کالکشن", href: "#collection" },
    secondaryCta: { label: "تست مجازی هوشمند", href: "#try-on" },
    visualLabel: "ONYX CAMPAIGN / ۰۱",
    indexLabel: "۰۱",
    visuals: [
      visual("aviator", "aviator-gold", "عینک آفتابی خلبانی با فریم طلایی و عدسی دودی", {
        left: "23%",
        top: "13%",
        size: "55%",
        rotate: -5,
        z: 5,
        priority: true,
      }),
      visual("round", "round-blue", "عینک آفتابی گرد با فریم آبی و عدسی گرادیان آبی", {
        left: "3%",
        top: "48%",
        size: "32%",
        rotate: -11,
        z: 2,
      }),
      visual("wayfarer", "wayfarer-noir", "عینک آفتابی ویفرر با فریم مشکی و عدسی دودی", {
        left: "58%",
        top: "35%",
        size: "37%",
        rotate: 7,
        z: 4,
      }),
      visual("cat-eye", "cat-eye-rose", "عینک آفتابی گربه‌ای با فریم مشکی و عدسی صورتی", {
        left: "64%",
        top: "8%",
        size: "30%",
        rotate: 11,
        z: 1,
      }),
      visual("oversized", "tortoise-amber", "عینک آفتابی با فریم لاک‌پشتی و عدسی کهربایی", {
        left: "36%",
        top: "63%",
        size: "34%",
        rotate: -8,
        z: 3,
      }),
    ],
  },
  {
    id: "campaign-sunglasses",
    label: "ONYX SHOP / مجموعه آفتابی",
    title: "وضوحی تازه،",
    titleAccent: "فرمی آرام",
    description:
      "فریم‌های آفتابی با خطوط سبک و متعادل؛ برای روزهایی که تمرکز، مهم‌ترین جزئیات است.",
    primaryCta: { label: "مشاهده کالکشن آفتابی", href: "#collection" },
    secondaryCta: { label: "راهنمای انتخاب فریم", href: "#contact" },
    visualLabel: "ONYX SHOP / ۰۲",
    indexLabel: "۰۲",
    visuals: [
      visual("wayfarer", "wayfarer-noir", "عینک آفتابی ویفرر با فریم مشکی مات", {
        left: "8%",
        top: "16%",
        size: "48%",
        rotate: -4,
        z: 4,
        priority: true,
      }),
      visual("round", "round-blue", "عینک آفتابی گرد با فریم آبی", {
        left: "55%",
        top: "8%",
        size: "36%",
        rotate: 6,
        z: 3,
      }),
      visual("oversized", "tortoise-amber", "عینک آفتابی با فریم لاک‌پشتی", {
        left: "4%",
        top: "57%",
        size: "38%",
        rotate: 5,
        z: 3,
      }),
      visual("cat-eye", "cat-eye-rose", "عینک آفتابی گربه‌ای با عدسی صورتی", {
        left: "53%",
        top: "53%",
        size: "33%",
        rotate: -9,
        z: 2,
      }),
      visual("shield", "black-iso", "عینک آفتابی با فریم مشکی و عدسی دودی", {
        left: "65%",
        top: "34%",
        size: "30%",
        rotate: 12,
        z: 1,
      }),
    ],
  },
  {
    id: "campaign-limited",
    label: "ONYX LIMITED / نسخه‌های محدود",
    title: "محدود،",
    titleAccent: "ماندگار",
    description:
      "نسخه‌های محدود با عدسی‌های عمیق و روکش‌های شامپاینی؛ روایتی از شب و نور.",
    primaryCta: { label: "کشف نسخه‌های محدود", href: "#collection" },
    secondaryCta: { label: "مشاوره با استودیو", href: "#contact" },
    visualLabel: "ONYX LIMITED / ۰۳",
    indexLabel: "۰۳",
    visuals: [
      visual("shield", "black-iso", "عینک آفتابی با فریم مشکی و عدسی دودی", {
        left: "17%",
        top: "14%",
        size: "58%",
        rotate: -3,
        z: 5,
        priority: true,
      }),
      visual("aviator", "aviator-gold", "عینک آفتابی خلبانی با فریم طلایی", {
        left: "2%",
        top: "44%",
        size: "34%",
        rotate: 8,
        z: 3,
      }),
      visual("cat-eye", "cat-eye-rose", "عینک آفتابی گربه‌ای با عدسی صورتی", {
        left: "64%",
        top: "43%",
        size: "31%",
        rotate: -8,
        z: 3,
      }),
      visual("oversized", "tortoise-amber", "عینک آفتابی با فریم لاک‌پشتی", {
        left: "36%",
        top: "63%",
        size: "31%",
        rotate: 4,
        z: 2,
      }),
      visual("round", "round-blue", "عینک آفتابی گرد با فریم آبی", {
        left: "67%",
        top: "7%",
        size: "27%",
        rotate: -12,
        z: 1,
      }),
    ],
  },
];