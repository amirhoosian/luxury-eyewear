import type React from "react";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import HomeView from "@/components/home/HomeView";
import HeroIntro from "@/components/home/HeroIntro";
import Hero from "@/components/Hero";
import TryOnTeaser from "@/components/TryOnTeaser";
import CartDrawer from "@/components/CartDrawer";
import Navbar from "@/components/Navbar";
import ProductDetails from "@/components/ProductDetails";
import { CartProvider, useCart } from "@/context/CartContext";
import { SessionProvider } from "@/context/SessionContext";
import type { CatalogFacets, CatalogPage } from "@/types";
import { FavoritesProvider } from "@/context/FavoritesContext";
import { products } from "@/data/products";

const homeCategories: CatalogFacets["categories"] = [
  { slug: "sunglasses", name: "عینک آفتابی", count: 2 },
  { slug: "eyeglasses", name: "عینک طبی", count: 2 },
];

vi.mock("next/image", () => ({
  default: (props: React.ComponentProps<"img"> & { fill?: boolean; priority?: boolean; sizes?: string }) => {
    const { fill: fillProp, priority: priorityProp, sizes: sizesProp, ...imageProps } = props;
    void fillProp;
    void priorityProp;
    void sizesProp;
    return <span role="img" aria-label={props.alt ?? ""} data-image-src={imageProps.src} />;
  },
}));

vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: React.ComponentProps<"a">) => <a href={href} {...props}>{children}</a>,
}));

vi.mock("@/services/catalog", () => ({
  listProducts: vi.fn(async (): Promise<CatalogPage> => ({
    products,
    total: products.length,
    page: 1,
    perPage: 8,
    totalPages: 1,
  })),
  getCatalogFacets: vi.fn(async (): Promise<CatalogFacets> => ({
    categories: [
      { slug: "sunglasses", name: "عینک آفتابی", count: 2 },
      { slug: "eyeglasses", name: "عینک طبی", count: 2 },
    ],
    brands: [{ slug: "aurora", name: "Aurora", count: 2 }],
  })),
  getRelatedProducts: vi.fn(async () => []),
  getFeaturedProducts: vi.fn(async () => []),
  getBestsellingProducts: vi.fn(async () => []),
  getProductBySlug: vi.fn(async () => undefined),
  catalogSortLabels: { newest: "جدیدترین", "price-asc": "ارزان‌ترین", "price-desc": "گران‌ترین", featured: "منتخب" },
}));

function AddToCartProbe() {
  const { addItem } = useCart();
  return <button type="button" onClick={() => void addItem({
    id: "test-product",
    name: "محصول آزمایشی",
    slug: "test-product",
    price: 1000,
    images: ["https://example.com/test.jpg"],
    category: "sunglasses",
    categoryLabel: "عینک آفتابی",
    description: "محصول آزمایشی",
    brand: "ناوا",
    brandSlug: "nava",
    basePrice: 1000,
    onSale: false,
    specifications: [],
    inStock: true,
    stockQuantity: 5,
    availableColors: [],
    isFeatured: false,
  }, { name: "مشکی", value: "#000" })}>افزودن محصول آزمایشی</button>;
}

function renderCartUi() {
  return render(<SessionProvider><FavoritesProvider><CartProvider><Navbar /><AddToCartProbe /><CartDrawer /></CartProvider></FavoritesProvider></SessionProvider>);
}

afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe("navigation and cart UI", () => {
  it("opens and closes the cart with the trigger, backdrop, and Escape", async () => {
    renderCartUi();
    fireEvent.click(screen.getByRole("button", { name: "باز کردن سبد خرید" }));
    expect(screen.getByRole("dialog", { name: "سبد خرید" })).toBeInTheDocument();

    fireEvent.keyDown(document, { key: "Escape" });
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "سبد خرید" })).not.toBeInTheDocument());

    fireEvent.click(screen.getByRole("button", { name: "باز کردن سبد خرید" }));
    fireEvent.click(screen.getByRole("button", { name: "بستن سبد خرید" }));
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "سبد خرید" })).not.toBeInTheDocument());
  });

  it("updates quantity, removes an item, and clears the cart in the drawer", () => {
    renderCartUi();
    fireEvent.click(screen.getByRole("button", { name: "افزودن محصول آزمایشی" }));
    const dialog = screen.getByRole("dialog", { name: "سبد خرید" });
    const quantity = within(dialog).getByLabelText("تعداد محصول آزمایشی");
    expect(quantity).toHaveTextContent("۱");

    fireEvent.click(within(dialog).getByRole("button", { name: "زیاد کردن" }));
    expect(quantity).toHaveTextContent("۲");
    fireEvent.click(within(dialog).getByRole("button", { name: "حذف" }));
    expect(within(dialog).getByText("سبد شما خالی است")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "افزودن محصول آزمایشی" }));
    fireEvent.click(within(screen.getByRole("dialog", { name: "سبد خرید" })).getByRole("button", { name: "پاک کردن سبد" }));
    expect(screen.getByText("سبد شما خالی است")).toBeInTheDocument();
  });

  it("links the drawer to checkout where discounts are validated server-side", async () => {
    renderCartUi();
    fireEvent.click(screen.getByRole("button", { name: "افزودن محصول آزمایشی" }));
    const dialog = await screen.findByRole("dialog", { name: "سبد خرید" });
    const checkoutLink = within(dialog).getByRole("link", { name: /ادامه به پرداخت/ });
    expect(checkoutLink).toHaveAttribute("href", "/checkout");
  });

  it("opens the mobile menu and closes it after navigation", () => {
    render(<SessionProvider><FavoritesProvider><CartProvider><Navbar /><CartDrawer /></CartProvider></FavoritesProvider></SessionProvider>);
    const menu = screen.getByRole("button", { name: "باز کردن منو" });
    const cart = screen.getByRole("button", { name: "باز کردن سبد خرید" });
    expect(cart).toHaveClass("cart-trigger");
    expect(cart.querySelector(".cart-icon")).toBeInTheDocument();
    expect(cart.querySelector(".cart-label")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /باز کردن سبد خرید، 0 کالا/ })).not.toBeInTheDocument();
    fireEvent.click(menu);
    expect(menu).toHaveAttribute("aria-expanded", "true");
    fireEvent.click(screen.getByRole("link", { name: "کلکسیون" }));
    expect(screen.getByRole("button", { name: "باز کردن منو" })).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(cart);
    expect(screen.getByRole("dialog", { name: "سبد خرید" })).toBeInTheDocument();
  });
});

describe("homepage interactions", () => {
  it("filters products through category cards and provides real destinations", () => {
    render(
      <SessionProvider>
        <FavoritesProvider>
          <CartProvider>
            <Hero />
            <HeroIntro />
            <HomeView categories={homeCategories} products={products} />
            <TryOnTeaser />
          </CartProvider>
        </FavoritesProvider>
      </SessionProvider>,
    );

    const collectionLinks = screen.getAllByRole("link", { name: /مشاهده کالکشن/ });
    expect(collectionLinks[0]).toHaveAttribute("href", "#collection");
    expect(screen.getByRole("link", { name: /تماس با ما/ })).toHaveAttribute("href", "#contact");
    expect(screen.getAllByRole("link", { name: /تست مجازی هوشمند/ }).length).toBeGreaterThan(0);

    const sunglassesLinks = screen.getAllByRole("link", { name: /عینک آفتابی/ });
    expect(sunglassesLinks[0]).toHaveAttribute("href", "/products?category=sunglasses");
  });

  it("validates the teaser email without claiming to store it or run AI", () => {
    render(
      <SessionProvider>
        <FavoritesProvider>
          <CartProvider>
            <Hero />
            <HomeView categories={homeCategories} products={products} />
            <TryOnTeaser />
          </CartProvider>
        </FavoritesProvider>
      </SessionProvider>,
    );
    const email = screen.getByLabelText("ایمیل");
    fireEvent.change(email, { target: { value: "not-an-email" } });
    fireEvent.click(screen.getByRole("button", { name: "ثبت ایمیل" }));
    expect(screen.getByText("لطفاً یک ایمیل معتبر وارد کنید.")).toBeInTheDocument();

    fireEvent.change(email, { target: { value: "hello@example.com" } });
    fireEvent.click(screen.getByRole("button", { name: "ثبت ایمیل" }));
    expect(screen.getByText(/فقط نمایشی است/)).toBeInTheDocument();
    expect(screen.queryByText(/هوش مصنوعی|دوربین/)).not.toBeInTheDocument();
  });

  it("selects a product color, changes quantity, and confirms the add action", async () => {
    const product = products[0];
    render(<SessionProvider><FavoritesProvider><CartProvider><Navbar /><ProductDetails product={product} /></CartProvider></FavoritesProvider></SessionProvider>);

    fireEvent.click(screen.getByRole("button", { name: "انتخاب کهربایی" }));
    fireEvent.click(screen.getAllByRole("button", { name: "زیاد کردن" })[0]);
    fireEvent.click(screen.getByRole("button", { name: "افزودن به سبد" }));

    expect(await screen.findByText("به سبد خرید شما اضافه شد.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "باز کردن سبد خرید" })).toHaveTextContent("2");
  });
});
