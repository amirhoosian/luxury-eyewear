# ناوا / قراردادهای پیشنهادی backend

رابط فعلی با داده‌های نمونه کار می‌کند. `src/data/admin.ts` یک `AdminRepository` کوچک دارد تا در آینده با درخواست‌های REST، WordPress یا یک سرویس backend جایگزین شود.

## منابع اصلی

- `Product`: `id`, `name`, `slug`, `price`, `images[]`, `category`, `description`, `dimensions`, `availableColors[]`, و در آینده `stock`, `isFeatured`, `isVisible`.
- `Category`: `id`, `name`, `slug`, `imageUrl`, `isVisible`, `sortOrder`.
- `Order`: `id`, `customerId`, `items[]`, `total`, `paymentStatus`, `fulfillmentStatus`, `createdAt`.
- `Customer`: `id`, `name`, `email`, `phone`, `createdAt`, و تاریخچه سفارش‌ها.
- `HomepageContent`: `heroSlides[]`, `featuredProductIds[]`, section visibility/order, and brand introduction content.
- `BrandVideo`: `id`, `title`, `description`, `posterUrl`, `videoUrl`, `isVisible`, `sortOrder`.
- `ContactMessage`: `id`, `name`, `email`, `phone`, `subject`, `message`, `createdAt`, `isRead`.

## عملیات پیشنهادی

رابط‌های ایجاد/ویرایش/حذف در داشبورد عمداً به‌صورت دمو هستند. لایه بعدی می‌تواند متدهای `list`, `get`, `create`, `update`, `delete` را به هر منبع اضافه کند. `ContactSubmitHandler` در `src/components/ContactForm.tsx` نقطه اتصال فرم تماس به `POST /contact-messages` یا CMS آینده است.

هیچ احراز هویت، پرداخت، آپلود فایل، پایگاه‌داده یا API route در این نسخه وجود ندارد.
