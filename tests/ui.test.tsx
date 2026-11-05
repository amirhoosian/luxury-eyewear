import type React from "react";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import Home from "@/app/page";
import CartDrawer from "@/components/CartDrawer";
import Navbar from "@/components/Navbar";
import ProductDetails from "@/components/ProductDetails";
import { CartProvider, useCart } from "@/context/CartContext";
import { DemoAuthProvider } from "@/context/DemoAuthContext";
import { FavoritesProvider } from "@/context/FavoritesContext";
import { products } from "@/data/products";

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

function AddToCartProbe() {
  const { addItem } = useCart();
  return <button type="button" onClick={() => addItem({
    id: "test-product",
    name: "محصول آزمایشی",
    slug: "test-product",
    price: 1000,
    images: ["https://example.com/test.jpg"],
    category: "sunglasses",
    description: "محصول آزمایشی",
    brand: "ناوا",
    dimensions: { frameWidth: 140, bridgeWidth: 20, templeLength: 145 },
    availableColors: [{ name: "مشکی", value: "#000" }],
  }, { name: "مشکی", value: "#000" })}>افزودن محصول آزمایشی</button>;
}

function renderCartUi() {
  return render(<DemoAuthProvider><FavoritesProvider><CartProvider><Navbar /><AddToCartProbe /><CartDrawer /></CartProvider></FavoritesProvider></DemoAuthProvider>);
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
    expect(quantity).toHaveTextContent("1");

    fireEvent.click(within(dialog).getByRole("button", { name: "زیاد کردن" }));
    expect(quantity).toHaveTextContent("2");
    fireEvent.click(within(dialog).getByRole("button", { name: "حذف" }));
    expect(within(dialog).getByText("سبد شما خالی است")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "افزودن محصول آزمایشی" }));
    fireEvent.click(within(screen.getByRole("dialog", { name: "سبد خرید" })).getByRole("button", { name: "پاک کردن سبد" }));
    expect(screen.getByText("سبد شما خالی است")).toBeInTheDocument();
  });

  it("validates, applies, and removes a coupon in the drawer", () => {
    renderCartUi();
    fireEvent.click(screen.getByRole("button", { name: "افزودن محصول آزمایشی" }));
    const dialog = screen.getByRole("dialog", { name: "سبد خرید" });
    const coupon = within(dialog).getByRole("textbox", { name: "کد تخفیف" });
    fireEvent.change(coupon, { target: { value: "NOT-VALID" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "اعمال" }));
    expect(within(dialog).getByText("کد تخفیف معتبر نیست یا منقضی شده است.")).toBeInTheDocument();

    fireEvent.change(coupon, { target: { value: "NAVA-DEMO" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "اعمال" }));
    expect(within(dialog).getByText("کد تخفیف با موفقیت اعمال شد.")).toBeInTheDocument();
    expect(within(dialog).getByText("NAVA-DEMO")).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole("button", { name: "حذف کد" }));
    expect(within(dialog).getByText("کد تخفیف حذف شد.")).toBeInTheDocument();
  });

  it("opens the mobile menu and closes it after navigation", () => {
    render(<DemoAuthProvider><FavoritesProvider><CartProvider><Navbar /><CartDrawer /></CartProvider></FavoritesProvider></DemoAuthProvider>);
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
    render(<DemoAuthProvider><FavoritesProvider><CartProvider><Home /></CartProvider></FavoritesProvider></DemoAuthProvider>);

    expect(screen.getByRole("link", { name: /مشاهده کلکسیون/ })).toHaveAttribute("href", "#collection");
    expect(screen.getByRole("link", { name: /تماس با ما/ })).toHaveAttribute("href", "#contact");
    expect(screen.getByRole("link", { name: /تست مجازی هوشمند/ })).toHaveAttribute("href", "#try-on");

    const limitedButtons = screen.getAllByRole("button", { name: /محدود/ });
    fireEvent.click(limitedButtons[0]);
    expect(screen.getByText("ماه شماره پنج")).toBeInTheDocument();
    expect(screen.getByText("نوا خاکی")).toBeInTheDocument();
    expect(screen.queryByText("سهند مشکی")).not.toBeInTheDocument();
  });

  it("validates the teaser email without claiming to store it or run AI", () => {
    render(<DemoAuthProvider><FavoritesProvider><CartProvider><Home /></CartProvider></FavoritesProvider></DemoAuthProvider>);
    const email = screen.getByLabelText("ایمیل");
    fireEvent.change(email, { target: { value: "not-an-email" } });
    fireEvent.click(screen.getByRole("button", { name: "ثبت ایمیل" }));
    expect(screen.getByText("لطفاً یک ایمیل معتبر وارد کنید.")).toBeInTheDocument();

    fireEvent.change(email, { target: { value: "hello@example.com" } });
    fireEvent.click(screen.getByRole("button", { name: "ثبت ایمیل" }));
    expect(screen.getByText(/فقط نمایشی است/)).toBeInTheDocument();
    expect(screen.queryByText(/هوش مصنوعی|دوربین/)).not.toBeInTheDocument();
  });

  it("selects a product color, changes quantity, and confirms the add action", () => {
    const product = products[0];
    render(<DemoAuthProvider><FavoritesProvider><CartProvider><Navbar /><ProductDetails product={product} /></CartProvider></FavoritesProvider></DemoAuthProvider>);

    fireEvent.click(screen.getByRole("button", { name: "انتخاب رنگ کهربایی" }));
    fireEvent.click(screen.getAllByRole("button", { name: "زیاد کردن" })[0]);
    fireEvent.click(screen.getByRole("button", { name: "افزودن به سبد" }));

    expect(screen.getByText("به سبد خرید شما اضافه شد.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "باز کردن سبد خرید" })).toHaveTextContent("2");
  });
});
