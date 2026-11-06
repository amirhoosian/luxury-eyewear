"use client";

import Link from "next/link";
import ProductForm from "@/components/admin/ProductForm";
import { SectionHeader } from "@/components/admin/ui";

export default function AdminNewProductPage() {
  return (
    <>
      <SectionHeader eyebrow="کاتالوگ / محصول جدید" title="افزودن محصول" />
      <p className="admin-muted-note">
        با پر کردن این فرم، محصول در بک‌اند فروشگاه ساخته می‌شود؛ تا وقتی «انتشار» نزنید در فروشگاه نمایش داده نمی‌شود.{" "}
        <Link href="/admin/products">بازگشت به فهرست محصولات</Link>
      </p>
      <ProductForm product={null} />
    </>
  );
}
