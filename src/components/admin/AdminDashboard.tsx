"use client";

import AdminNavIcon from "@/components/admin/AdminNavIcon";
import AppearanceControls from "@/components/AppearanceControls";
import ProductImage from "@/components/ProductImage";
import {
  adminRepository,
  type AdminCustomer,
  type AdminMessage,
  type AdminOrder,
  type AdminSection,
} from "@/data/admin";
import { categoryLabels, products } from "@/data/products";
import {
  ArrowLeft,
  ArrowUpRight,
  DotsSixVertical,
  EnvelopeSimple,
  List,
  PencilSimple,
  Play,
  Plus,
  Trash,
  X,
} from "@phosphor-icons/react";
import Link from "next/link";
import { useMemo, useState, type FormEvent } from "react";

const navigation: { id: AdminSection; label: string }[] = [
  { id: "overview", label: "نمای کلی" },
  { id: "products", label: "محصولات" },
  { id: "categories", label: "دسته‌بندی‌ها" },
  { id: "orders", label: "سفارش‌ها" },
  { id: "customers", label: "مشتریان" },
  { id: "homepage", label: "محتوای صفحه اصلی" },
  { id: "videos", label: "ویدئوهای برند" },
  { id: "messages", label: "پیام‌های تماس" },
  { id: "appearance", label: "ظاهر و پوسته" },
  { id: "settings", label: "تنظیمات فروشگاه" },
];

const formatPrice = (price: number) =>
  `${new Intl.NumberFormat("fa-IR").format(price)} تومان`;

function SectionHeader({
  eyebrow,
  title,
  action,
  onAction,
}: {
  eyebrow: string;
  title: string;
  action?: string;
  onAction?: () => void;
}) {
  return (
    <div className="admin-section-header">
      <div>
        <span className="admin-eyebrow">{eyebrow}</span>
        <h2>{title}</h2>
      </div>
      {action && (
        <button
          className="admin-primary-button"
          type="button"
          onClick={onAction}
        >
          {action}
          <Plus size={15} weight="regular" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

function EmptyState({ children }: { children: string }) {
  return (
    <div className="admin-empty">
      <span className="admin-empty-mark" aria-hidden="true">
        N
      </span>
      <p>{children}</p>
    </div>
  );
}

function Overview({
  onNavigate,
}: {
  onNavigate: (section: AdminSection) => void;
}) {
  const data = adminRepository.getSnapshot();
  return (
    <>
      <SectionHeader eyebrow="مرکز کنترل / ناوا" title="صبح بخیر، مدیر ناوا" />
      <div className="admin-stats">
        {data.stats.map((stat) => (
          <article className="admin-stat" key={stat.label}>
            <span>{stat.label}</span>
            <strong>{stat.value}</strong>
            <small>{stat.detail}</small>
          </article>
        ))}
      </div>
      <div className="admin-overview-grid">
        <section className="admin-panel">
          <div className="admin-panel-heading">
            <div>
              <span className="admin-eyebrow">آخرین رویدادها</span>
              <h3>فعالیت اخیر</h3>
            </div>
            <button
              className="admin-text-button"
              type="button"
              onClick={() => onNavigate("orders")}
            >
              مشاهده سفارش‌ها{" "}
              <ArrowUpRight size={14} weight="regular" aria-hidden="true" />
            </button>
          </div>
          <div className="activity-list">
            {data.activity.map((item) => (
              <div className="activity-item" key={item.title}>
                <span className="activity-dot" />
                <div>
                  <strong>{item.title}</strong>
                  <small>{item.detail}</small>
                </div>
                <time>{item.time}</time>
              </div>
            ))}
          </div>
        </section>
        <section className="admin-panel admin-quick-panel">
          <span className="admin-eyebrow">دسترسی سریع</span>
          <h3>امروز چه چیزی را مدیریت می‌کنید؟</h3>
          <p>
            این داشبورد با داده‌های نمونه طراحی شده و برای اتصال به سرویس آینده
            آماده است.
          </p>
          <div className="admin-quick-actions">
            <button type="button" onClick={() => onNavigate("products")}>
              <Plus size={14} aria-hidden="true" /> افزودن محصول
            </button>
            <button type="button" onClick={() => onNavigate("homepage")}>
              <PencilSimple size={14} aria-hidden="true" /> ویرایش صفحه اصلی
            </button>
            <button type="button" onClick={() => onNavigate("messages")}>
              <EnvelopeSimple size={14} aria-hidden="true" /> پیام‌های جدید
            </button>
          </div>
        </section>
      </div>
    </>
  );
}

function ProductsSection() {
  const [query, setQuery] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [notice, setNotice] = useState("");
  const filtered = useMemo(
    () =>
      products.filter(
        (product) =>
          product.name.includes(query) || product.slug.includes(query),
      ),
    [query],
  );
  return (
    <>
      <SectionHeader
        eyebrow="کاتالوگ / مدیریت"
        title="محصولات"
        action={showForm ? "بستن فرم" : "افزودن محصول"}
        onAction={() => setShowForm((value) => !value)}
      />
      {showForm && (
        <form
          className="admin-form admin-product-form"
          onSubmit={(event) => {
            event.preventDefault();
            setShowForm(false);
            setNotice("محصول جدید به‌صورت نمایشی آماده شد.");
          }}
        >
          <div className="admin-form-title">
            <h3>محصول جدید</h3>
            <span>پیش‌نویس محلی</span>
          </div>
          <div className="admin-form-grid">
            <label>
              نام محصول
              <input required placeholder="مثلاً آینه روشن" />
            </label>
            <label>
              اسلاگ
              <input required placeholder="ayna-roshan" />
            </label>
            <label>
              قیمت
              <input required type="number" placeholder="۱۲۸۰۰۰۰۰" />
            </label>
            <label>
              دسته‌بندی
              <select defaultValue="sunglasses">
                <option value="sunglasses">آفتابی</option>
                <option value="optical">طبی</option>
                <option value="limited">محدود</option>
              </select>
            </label>
            <label className="admin-form-wide">
              توضیحات
              <textarea rows={3} placeholder="توضیح کوتاه محصول" />
            </label>
          </div>
          <div className="admin-check-row">
            <label>
              <input type="checkbox" /> محصول ویژه
            </label>
            <label>
              <input type="checkbox" defaultChecked /> قابل نمایش
            </label>
            <label>
              <input type="checkbox" /> پرفروش
            </label>
          </div>
          <button className="admin-primary-button" type="submit">
            ذخیره پیش‌نویس
          </button>
        </form>
      )}
      {notice && (
        <p className="admin-notice" role="status">
          {notice}
        </p>
      )}
      <div className="admin-toolbar">
        <label className="admin-search">
          جست‌وجوی محصول
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="نام یا اسلاگ"
          />
        </label>
        <span>{filtered.length} محصول نمایشی</span>
      </div>
      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>محصول</th>
              <th>SKU</th>
              <th>دسته‌بندی</th>
              <th>قیمت</th>
              <th>موجودی</th>
              <th>وضعیت</th>
              <th>
                <span className="sr-only">عملیات</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((product, index) => (
              <tr key={product.id}>
                <td>
                  <div className="admin-product-cell">
                    <span className="admin-thumb">
                      <ProductImage
                        src={product.images[0]}
                        alt=""
                        productName={product.name}
                        fill
                        sizes="48px"
                      />
                    </span>
                    <strong>{product.name}</strong>
                  </div>
                </td>
                <td>{product.id}</td>
                <td>{categoryLabels[product.category]}</td>
                <td>{formatPrice(product.price)}</td>
                <td>{index % 2 === 0 ? "۱۸" : "۷"}</td>
                <td>
                  <span className="status-pill status-active">فعال</span>
                </td>
                <td>
                  <button
                    className="admin-icon-button"
                    type="button"
                    onClick={() =>
                      setNotice(
                        `ویرایش ${product.name} برای اتصال آینده آماده است.`,
                      )
                    }
                    aria-label={`ویرایش ${product.name}`}
                  >
                    <PencilSimple size={14} aria-hidden="true" />
                  </button>
                  <button
                    className="admin-icon-button danger"
                    type="button"
                    onClick={() => {
                      if (window.confirm(`حذف ${product.name}؟`))
                        setNotice("حذف فقط در رابط نمایشی انجام می‌شود.");
                    }}
                    aria-label={`حذف ${product.name}`}
                  >
                    <Trash size={14} aria-hidden="true" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

function CategoriesSection() {
  const [notice, setNotice] = useState("");
  return (
    <>
      <SectionHeader
        eyebrow="ساختار فروشگاه"
        title="دسته‌بندی‌ها"
        action="افزودن دسته‌بندی"
        onAction={() =>
          setNotice("فرم دسته‌بندی جدید در اتصال آینده فعال می‌شود.")
        }
      />
      {notice && <p className="admin-notice">{notice}</p>}
      <div className="admin-category-grid">
        {adminRepository.getSnapshot().categories.map((category) => (
          <article className="admin-category-card" key={category.id}>
            <div className="category-placeholder">
              {category.name.slice(0, 1)}
            </div>
            <div>
              <span className="admin-eyebrow">/{category.slug}</span>
              <h3>{category.name}</h3>
              <p>{category.productCount} محصول در کاتالوگ</p>
            </div>
            <div className="admin-card-actions">
              <span
                className={`status-pill ${category.isVisible ? "status-active" : "status-muted"}`}
              >
                {category.isVisible ? "قابل نمایش" : "پنهان"}
              </span>
              <button
                type="button"
                onClick={() =>
                  setNotice(
                    `ویرایش ${category.name} برای اتصال آینده آماده است.`,
                  )
                }
              >
                ویرایش
              </button>
            </div>
          </article>
        ))}
      </div>
      <form
        className="admin-form admin-inline-form"
        onSubmit={(event) => {
          event.preventDefault();
          setNotice("دسته‌بندی به‌صورت پیش‌نویس آماده شد.");
        }}
      >
        <h3>افزودن سریع</h3>
        <div className="admin-form-grid">
          <label>
            نام دسته‌بندی
            <input required placeholder="نام فارسی" />
          </label>
          <label>
            اسلاگ
            <input required placeholder="category-slug" />
          </label>
          <label>
            تصویر <input type="text" placeholder="URL تصویر / بعداً" />
          </label>
        </div>
        <button className="admin-secondary-button" type="submit">
          ذخیره دسته‌بندی
        </button>
      </form>
    </>
  );
}

function OrdersSection() {
  const [selected, setSelected] = useState<AdminOrder | null>(null);
  const orders = adminRepository.getSnapshot().orders;
  return (
    <>
      <SectionHeader eyebrow="فروش / عملیات" title="سفارش‌ها" />
      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>شماره</th>
              <th>مشتری</th>
              <th>تاریخ</th>
              <th>مبلغ</th>
              <th>پرداخت</th>
              <th>ارسال</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {orders.map((order) => (
              <tr key={order.id}>
                <td>
                  <strong>#{order.id}</strong>
                </td>
                <td>{order.customer}</td>
                <td>{order.date}</td>
                <td>{formatPrice(order.total)}</td>
                <td>
                  <span
                    className={`status-pill ${order.payment === "پرداخت شده" ? "status-active" : "status-warning"}`}
                  >
                    {order.payment}
                  </span>
                </td>
                <td>{order.fulfillment}</td>
                <td>
                  <button
                    className="admin-icon-button"
                    type="button"
                    onClick={() => setSelected(order)}
                  >
                    جزئیات
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {selected && (
        <div className="admin-detail-panel">
          <button
            className="admin-close-button"
            type="button"
            onClick={() => setSelected(null)}
            aria-label="بستن جزئیات سفارش"
          >
            <X size={20} aria-hidden="true" />
          </button>
          <span className="admin-eyebrow">جزئیات سفارش</span>
          <h3>
            #{selected.id} / {selected.customer}
          </h3>
          <p>
            {selected.date} · {formatPrice(selected.total)}
          </p>
          <div className="detail-line">
            <span>وضعیت پرداخت</span>
            <strong>{selected.payment}</strong>
          </div>
          <div className="detail-line">
            <span>وضعیت ارسال</span>
            <strong>{selected.fulfillment}</strong>
          </div>
          <button className="admin-secondary-button" type="button">
            تغییر وضعیت (دمو)
          </button>
        </div>
      )}
    </>
  );
}

function CustomersSection() {
  const [selected, setSelected] = useState<AdminCustomer | null>(null);
  return (
    <>
      <SectionHeader eyebrow="رابطه با مشتری" title="مشتریان" />
      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>مشتری</th>
              <th>ایمیل</th>
              <th>تلفن</th>
              <th>سفارش‌ها</th>
              <th>عضویت</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {adminRepository.getSnapshot().customers.map((customer) => (
              <tr key={customer.id}>
                <td>
                  <strong>{customer.name}</strong>
                  <small className="table-subline">{customer.id}</small>
                </td>
                <td>{customer.email}</td>
                <td>{customer.phone}</td>
                <td>{customer.orders}</td>
                <td>{customer.joined}</td>
                <td>
                  <button
                    className="admin-icon-button"
                    type="button"
                    onClick={() => setSelected(customer)}
                  >
                    مشاهده
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {selected && (
        <div className="admin-detail-panel">
          <button
            className="admin-close-button"
            type="button"
            onClick={() => setSelected(null)}
            aria-label="بستن پروفایل مشتری"
          >
            <X size={20} aria-hidden="true" />
          </button>
          <span className="admin-eyebrow">پروفایل مشتری</span>
          <h3>{selected.name}</h3>
          <p>
            {selected.email} · {selected.phone}
          </p>
          <div className="detail-line">
            <span>تعداد سفارش</span>
            <strong>{selected.orders} سفارش</strong>
          </div>
          <div className="detail-line">
            <span>تاریخ عضویت</span>
            <strong>{selected.joined}</strong>
          </div>
          <EmptyState>
            تاریخچه سفارش‌ها پس از اتصال به backend اینجا نمایش داده می‌شود.
          </EmptyState>
        </div>
      )}
    </>
  );
}

function HomepageSection() {
  const [notice, setNotice] = useState("");
  const data = adminRepository.getSnapshot();
  return (
    <>
      <SectionHeader
        eyebrow="محتوای قابل ویرایش"
        title="صفحه اصلی"
        action="افزودن اسلاید"
        onAction={() => setNotice("اسلاید جدید در حالت پیش‌نویس ایجاد شد.")}
      />
      {notice && <p className="admin-notice">{notice}</p>}
      <div className="admin-content-list">
        {data.heroSlides.map((slide) => (
          <div className="admin-content-row" key={slide.id}>
            <span className="drag-handle" aria-hidden="true">
              <DotsSixVertical size={20} aria-hidden="true" />
            </span>
            <div>
              <strong>{slide.title}</strong>
              <small>
                محصول: {slide.product} · ترتیب {slide.order}
              </small>
            </div>
            <span
              className={`status-pill ${slide.isVisible ? "status-active" : "status-muted"}`}
            >
              {slide.isVisible ? "نمایش" : "پنهان"}
            </span>
            <button
              className="admin-icon-button"
              type="button"
              onClick={() =>
                setNotice(`ویرایش ${slide.id} برای اتصال آینده آماده است.`)
              }
            >
              ویرایش
            </button>
          </div>
        ))}
      </div>
      <div className="admin-form admin-section-settings">
        <h3>بخش‌های صفحه</h3>
        {[
          "دسته‌بندی‌ها",
          "کلکسیون محصولات",
          "فیلم معرفی برند",
          "تست مجازی",
        ].map((section) => (
          <label className="admin-toggle-row" key={section}>
            <span>{section}</span>
            <input type="checkbox" defaultChecked />
          </label>
        ))}
      </div>
    </>
  );
}

function VideosSection() {
  const [videos, setVideos] = useState(
    () => adminRepository.getSnapshot().videos,
  );
  const [showForm, setShowForm] = useState(false);
  const [notice, setNotice] = useState("");
  const addVideo = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setShowForm(false);
    setNotice("ویدئو به‌صورت پیش‌نویس آماده شد؛ فایل هنوز آپلود نشده است.");
  };
  return (
    <>
      <SectionHeader
        eyebrow="محتوای کمپین"
        title="ویدئوهای برند"
        action={showForm ? "بستن فرم" : "افزودن ویدئو"}
        onAction={() => setShowForm((value) => !value)}
      />
      {notice && <p className="admin-notice">{notice}</p>}
      {showForm && (
        <form className="admin-form" onSubmit={addVideo}>
          <h3>ویدئوی جدید</h3>
          <div className="admin-form-grid">
            <label>
              عنوان
              <input required placeholder="عنوان ویدئو" />
            </label>
            <label>
              آدرس ویدئو
              <input type="url" placeholder="https://…" />
            </label>
            <label className="admin-form-wide">
              توضیح
              <textarea rows={3} />
            </label>
          </div>
          <div className="admin-upload-placeholder">
            جایگاه آپلود پوستر و ویدئو · اتصال فضای ابری در آینده
          </div>
          <button className="admin-primary-button" type="submit">
            ذخیره پیش‌نویس
          </button>
        </form>
      )}
      <div className="admin-video-grid">
        {videos.map((video) => (
          <article className="admin-video-card" key={video.id}>
            <div className="admin-video-thumb">
              <ProductImage
                src={video.posterUrl}
                alt={video.title}
                productName={video.title}
                fill
                sizes="(max-width: 700px) 100vw, 320px"
              />
              <span className="admin-video-play">
                <Play size={14} weight="fill" aria-hidden="true" />
              </span>
            </div>
            <div className="admin-video-card-body">
              <span className="admin-eyebrow">
                {video.videoUrl ? "ویدئوی آماده" : "پوستر / بدون فایل"}
              </span>
              <h3>{video.title}</h3>
              <p>{video.description}</p>
              <div>
                <button
                  className="admin-icon-button"
                  type="button"
                  onClick={() =>
                    setNotice("پیش‌نمایش ویدئو به backend آینده متصل می‌شود.")
                  }
                >
                  پیش‌نمایش
                </button>
                <button
                  className="admin-icon-button"
                  type="button"
                  onClick={() =>
                    setNotice("ویرایش ویدئو برای اتصال آینده آماده است.")
                  }
                >
                  ویرایش
                </button>
                <button
                  className="admin-icon-button danger"
                  type="button"
                  onClick={() =>
                    setVideos((current) =>
                      current.filter((item) => item.id !== video.id),
                    )
                  }
                >
                  حذف
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>
      {videos.length === 0 && (
        <EmptyState>هنوز ویدئویی ثبت نشده است.</EmptyState>
      )}
    </>
  );
}

function MessagesSection() {
  const [messages, setMessages] = useState(
    () => adminRepository.getSnapshot().messages,
  );
  const [selected, setSelected] = useState<AdminMessage | null>(null);
  return (
    <>
      <SectionHeader eyebrow="ارتباط با مشتری" title="پیام‌های تماس" />
      <div className="admin-message-layout">
        <div className="admin-message-list">
          {messages.map((message) => (
            <button
              className={`admin-message-row ${message.isRead ? "" : "is-unread"}`}
              type="button"
              key={message.id}
              onClick={() => {
                setSelected(message);
                setMessages((current) =>
                  current.map((item) =>
                    item.id === message.id ? { ...item, isRead: true } : item,
                  ),
                );
              }}
            >
              <span className="message-avatar">
                {message.sender.slice(0, 1)}
              </span>
              <span>
                <strong>{message.sender}</strong>
                <small>{message.subject}</small>
              </span>
              <time>{message.date}</time>
            </button>
          ))}
        </div>
        {selected ? (
          <article className="admin-message-detail">
            <span className="admin-eyebrow">
              {selected.id} · {selected.date}
            </span>
            <h3>{selected.subject}</h3>
            <p className="message-sender">
              از {selected.sender} · {selected.email}
            </p>
            <p className="message-body">{selected.message}</p>
            <button
              className="admin-secondary-button"
              type="button"
              onClick={() => undefined}
            >
              پاسخ (به‌زودی)
            </button>
          </article>
        ) : (
          <EmptyState>یک پیام را برای مشاهده جزئیات انتخاب کنید.</EmptyState>
        )}
      </div>
    </>
  );
}

function AppearanceSection() {
  return (
    <>
      <SectionHeader eyebrow="هویت بصری" title="ظاهر و پوسته" />
      <div className="admin-appearance-panel">
        <div>
          <h3>پوسته و پالت</h3>
          <p>انتخاب شما در فروشگاه و داشبورد ذخیره می‌شود.</p>
          <AppearanceControls />
        </div>
        <div className="admin-logo-placeholder">
          <span>N</span>
          <p>
            جایگاه لوگو
            <br />
            <small>آپلود در اتصال آینده</small>
          </p>
        </div>
      </div>
      <div className="admin-form admin-section-settings">
        <h3>تنظیمات ویژوال فروشگاه</h3>
        {[
          "نمایش لوگو در هدر",
          "فیلتر تک‌رنگ تصاویر محصول",
          "نمایش قیمت در هیرو",
          "نمایش انیمیشن‌های انتقالی",
        ].map((label, index) => (
          <label className="admin-toggle-row" key={label}>
            <span>{label}</span>
            <input type="checkbox" defaultChecked={index < 3} />
          </label>
        ))}
      </div>
    </>
  );
}

function SettingsSection() {
  const [saved, setSaved] = useState(false);
  return (
    <>
      <SectionHeader eyebrow="پیکربندی" title="تنظیمات فروشگاه" />
      <form
        className="admin-form admin-settings-form"
        onSubmit={(event) => {
          event.preventDefault();
          setSaved(true);
        }}
      >
        <h3>اطلاعات عمومی</h3>
        <div className="admin-form-grid">
          <label>
            نام فروشگاه
            <input defaultValue="ناوا" />
          </label>
          <label>
            ایمیل پشتیبانی
            <input type="email" defaultValue="hello@nava-eyewear.ir" />
          </label>
          <label>
            شماره تماس
            <input defaultValue="۰۲۱ ۸۸۸۸ ۱۴۰۳" />
          </label>
          <label>
            واحد پول
            <select defaultValue="toman">
              <option value="toman">تومان</option>
              <option value="rial">ریال</option>
            </select>
          </label>
          <label className="admin-form-wide">
            آدرس فروشگاه
            <textarea defaultValue="تهران، خیابان کریم‌خان" rows={3} />
          </label>
        </div>
        <h3>تنظیمات اتصال</h3>
        <div className="admin-integration-note">
          اتصال API، احراز هویت، پرداخت و ذخیره‌سازی فایل در نسخه backend اضافه
          خواهد شد.
        </div>
        <button className="admin-primary-button" type="submit">
          ذخیره تنظیمات
        </button>
        {saved && (
          <p className="admin-notice" role="status">
            تنظیمات فقط در این نمونه ذخیره شد.
          </p>
        )}
      </form>
    </>
  );
}

export default function AdminDashboard() {
  const [activeSection, setActiveSection] = useState<AdminSection>("overview");
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const content = {
    overview: <Overview onNavigate={setActiveSection} />,
    products: <ProductsSection />,
    categories: <CategoriesSection />,
    orders: <OrdersSection />,
    customers: <CustomersSection />,
    homepage: <HomepageSection />,
    videos: <VideosSection />,
    messages: <MessagesSection />,
    appearance: <AppearanceSection />,
    settings: <SettingsSection />,
  }[activeSection];

  return (
    <div className="admin-app">
      <aside className={`admin-sidebar ${isSidebarOpen ? "is-open" : ""}`}>
        <div className="admin-brand">
          <span className="wordmark-mark">N</span>
          <div>
            <strong>ناوا</strong>
            <small>پنل مدیریت</small>
          </div>
        </div>
        <nav className="admin-nav" aria-label="منوی مدیریت">
          {navigation.map((item) => (
            <button
              className={activeSection === item.id ? "is-active" : ""}
              type="button"
              key={item.id}
              onClick={() => {
                setActiveSection(item.id);
                setIsSidebarOpen(false);
              }}
            >
              <AdminNavIcon name={item.id} />
              {item.label}
              {item.id === "messages" && <b>۳</b>}
            </button>
          ))}
        </nav>
        <Link className="admin-store-link" href="/">
          <ArrowLeft size={14} aria-hidden="true" /> بازگشت به فروشگاه
        </Link>
      </aside>
      {isSidebarOpen && (
        <button
          className="admin-sidebar-backdrop"
          type="button"
          aria-label="بستن منوی مدیریت"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}
      <main className="admin-main">
        <header className="admin-topbar">
          <button
            className="admin-mobile-menu"
            type="button"
            aria-label="باز کردن منوی مدیریت"
            onClick={() => setIsSidebarOpen(true)}
          >
            <List size={20} aria-hidden="true" />
          </button>
          <div>
            <span className="admin-demo-badge">
              نسخه نمایشی / بدون backend - داده‌های واقعی در Directus مدیریت
              می‌شوند
            </span>
            <span className="admin-date">شنبه، ۲۴ آبان ۱۴۰۳</span>
          </div>
          <AppearanceControls compact />
        </header>
        <div className="admin-content">{content}</div>
      </main>
    </div>
  );
}
