import type { Coupon } from "@/types";

// Demo-only data for frontend coupon interaction; it is not a live promotion.
export const demoCoupons: Coupon[] = [
  {
    code: "NAVA-DEMO",
    label: "کد آزمایشی رابط کاربری",
    discountType: "percentage",
    discountValue: 10,
    isDemo: true,
  },
];

export function findCoupon(code: string): Coupon | undefined {
  const normalizedCode = code.trim().toUpperCase();
  return demoCoupons.find((coupon) => coupon.code === normalizedCode);
}
