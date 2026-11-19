/**
 * Shared support-chat department catalogue.
 *
 * Safe to import from both server (Route Handlers) and client components: it
 * contains no secrets and no server-only dependencies. Icons live in the chat
 * component so this module stays framework-agnostic.
 */

export const supportDepartments = [
  { id: "purchase", label: "مشاوره خرید و انتخاب عینک" },
  { id: "order", label: "پیگیری سفارش و ارسال" },
  { id: "after_sales", label: "پشتیبانی و خدمات پس از فروش" },
  { id: "business", label: "همکاری و امور تجاری" },
  { id: "other", label: "سایر موارد" },
] as const;

export type SupportDepartmentId = (typeof supportDepartments)[number]["id"];

export function isSupportDepartment(value: string): value is SupportDepartmentId {
  return supportDepartments.some((department) => department.id === value);
}

export function supportDepartmentLabel(id: string): string {
  return supportDepartments.find((department) => department.id === id)?.label ?? "سایر موارد";
}