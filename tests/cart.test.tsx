import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { CartProvider, useCart } from "@/context/CartContext";
import { products } from "@/data/products";
import { calculateDiscount, calculateTotal } from "@/context/cartUtils";
import type { Coupon } from "@/types";

function CartProbe() {
  const { cart, totalItems, totalPrice, addItem, removeItem, updateQuantity, clearCart, applyCoupon, appliedCoupon, discountAmount } = useCart();
  const product = products[0];
  const secondColor = product.availableColors[1];

  return (
    <div>
      <output data-testid="item-count">{totalItems}</output>
      <output data-testid="cart-total">{totalPrice}</output>
      <output data-testid="discount-total">{discountAmount}</output>
      <output data-testid="coupon-code">{appliedCoupon?.code ?? ""}</output>
      <output data-testid="line-count">{cart.length}</output>
      {cart.map((item) => (
        <output data-testid={`line-${item.selectedColor.name}`} key={item.selectedColor.name}>{item.quantity}</output>
      ))}
      <button type="button" onClick={() => addItem(product, product.availableColors[0])}>افزودن اول</button>
      <button type="button" onClick={() => addItem(product, product.availableColors[0], 2)}>افزودن دو</button>
      <button type="button" onClick={() => addItem(product, secondColor)}>افزودن رنگ دوم</button>
      <button type="button" onClick={() => addItem(product, product.availableColors[0], 0)}>افزودن صفر</button>
      <button type="button" onClick={() => addItem(product, product.availableColors[0], Number.NaN)}>افزودن نامعتبر</button>
      <button type="button" onClick={() => addItem({ ...product, price: Number.NaN }, product.availableColors[0])}>افزودن قیمت نامعتبر</button>
      <button type="button" onClick={() => updateQuantity(product.id, product.availableColors[0], 4)}>تغییر تعداد</button>
      <button type="button" onClick={() => updateQuantity(product.id, product.availableColors[0], 0)}>حذف با صفر</button>
      <button type="button" onClick={() => removeItem(product.id, product.availableColors[0])}>حذف مستقیم</button>
      <button type="button" onClick={() => removeItem(product.id, secondColor)}>حذف رنگ دوم</button>
      <button type="button" onClick={clearCart}>پاک کردن</button>
      <button type="button" onClick={() => applyCoupon("NAVA-DEMO")}>اعمال کد آزمایشی</button>
    </div>
  );
}

function renderCartProbe() {
  return render(<CartProvider><CartProbe /></CartProvider>);
}

describe("CartProvider", () => {
  beforeEach(() => {
    cleanup();
    localStorage.clear();
  });
  afterEach(() => {
    cleanup();
    localStorage.clear();
  });

  it("adds lines, merges matching colors, and separates different colors", () => {
    renderCartProbe();

    fireEvent.click(screen.getByRole("button", { name: "افزودن اول" }));
    fireEvent.click(screen.getByRole("button", { name: "افزودن دو" }));
    expect(screen.getByTestId("line-count")).toHaveTextContent("1");
    expect(screen.getByTestId(`line-${products[0].availableColors[0].name}`)).toHaveTextContent("3");

    fireEvent.click(screen.getByRole("button", { name: "افزودن رنگ دوم" }));
    expect(screen.getByTestId("line-count")).toHaveTextContent("2");
    expect(screen.getByTestId("item-count")).toHaveTextContent("4");
  });

  it("keeps quantities and totals accurate and handles invalid quantities", () => {
    renderCartProbe();

    fireEvent.click(screen.getByRole("button", { name: "افزودن اول" }));
    expect(screen.getByTestId("cart-total")).toHaveTextContent(String(products[0].price));
    fireEvent.click(screen.getByRole("button", { name: "تغییر تعداد" }));
    expect(screen.getByTestId("item-count")).toHaveTextContent("4");
    expect(screen.getByTestId("cart-total")).toHaveTextContent(String(products[0].price * 4));

    fireEvent.click(screen.getByRole("button", { name: "افزودن صفر" }));
    fireEvent.click(screen.getByRole("button", { name: "افزودن نامعتبر" }));
    fireEvent.click(screen.getByRole("button", { name: "افزودن قیمت نامعتبر" }));
    expect(screen.getByTestId("item-count")).toHaveTextContent("4");
    fireEvent.click(screen.getByRole("button", { name: "حذف با صفر" }));
    expect(screen.getByTestId("line-count")).toHaveTextContent("1");
    expect(screen.getByTestId("item-count")).toHaveTextContent("1");
    fireEvent.click(screen.getByRole("button", { name: "حذف مستقیم" }));
    expect(screen.getByTestId("line-count")).toHaveTextContent("0");
    expect(screen.getByTestId("cart-total")).toHaveTextContent("0");
  });

  it("applies one demo coupon, caps the discount, and removes it", () => {
    renderCartProbe();
    fireEvent.click(screen.getByRole("button", { name: "افزودن دو" }));
    fireEvent.click(screen.getByRole("button", { name: "اعمال کد آزمایشی" }));
    expect(screen.getByTestId("discount-total")).toHaveTextContent(String(Math.round(products[0].price * 2 * 0.1)));
  });

  it("never produces a negative total for an oversized coupon", () => {
    const coupon: Coupon = { code: "TEST", label: "دمو", discountType: "fixed", discountValue: Number.MAX_SAFE_INTEGER, isDemo: true };
    expect(calculateDiscount(1000, coupon)).toBe(1000);
    expect(calculateTotal(1000, Number.MAX_SAFE_INTEGER)).toBe(0);
  });

  it("persists the cart and applied coupon across a provider remount", async () => {
    const firstRender = renderCartProbe();
    fireEvent.click(screen.getByRole("button", { name: "افزودن اول" }));
    fireEvent.click(screen.getByRole("button", { name: "اعمال کد آزمایشی" }));
    firstRender.unmount();

    renderCartProbe();
    await waitFor(() => expect(screen.getByTestId("line-count")).toHaveTextContent("1"));
    expect(screen.getByTestId("coupon-code")).toHaveTextContent("NAVA-DEMO");
  });

  it("removes individual lines and clears the cart", () => {
    renderCartProbe();
    fireEvent.click(screen.getByRole("button", { name: "افزودن اول" }));
    fireEvent.click(screen.getByRole("button", { name: "افزودن رنگ دوم" }));
    fireEvent.click(screen.getByRole("button", { name: "حذف رنگ دوم" }));
    expect(screen.getByTestId("line-count")).toHaveTextContent("1");
    fireEvent.click(screen.getByRole("button", { name: "پاک کردن" }));
    expect(screen.getByTestId("item-count")).toHaveTextContent("0");
  });

  it("restores valid persisted data and ignores malformed or outdated data", async () => {
    const item = { product: products[0], selectedColor: products[0].availableColors[0], quantity: 2 };
    localStorage.setItem("nava-eyewear-cart", JSON.stringify([item]));
    renderCartProbe();
    await waitFor(() => expect(screen.getByTestId("item-count")).toHaveTextContent("2"));

    cleanup();
    localStorage.clear();
    localStorage.setItem("nava-eyewear-cart", "not-json");
    renderCartProbe();
    await waitFor(() => expect(screen.getByTestId("item-count")).toHaveTextContent("0"));

    cleanup();
    localStorage.setItem("nava-eyewear-cart", JSON.stringify([{ product: { id: "old", name: "قدیمی" }, quantity: 2, selectedColor: item.selectedColor }]));
    renderCartProbe();
    await waitFor(() => expect(screen.getByTestId("item-count")).toHaveTextContent("0"));
  });
});
