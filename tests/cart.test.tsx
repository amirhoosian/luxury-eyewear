import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CartProvider, useCart } from "@/context/CartContext";
import { SessionProvider } from "@/context/SessionContext";
import { products } from "@/data/products";
import { calculateSubtotal, mergeCartItems } from "@/context/cartUtils";

vi.mock("@/context/SessionContext", async (importOriginal) => {
  const original = await importOriginal<typeof import("@/context/SessionContext")>();
  return {
    ...original,
    SessionProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
    useSession: () => ({ user: null, status: "guest", signIn: vi.fn(), signOut: vi.fn(), reload: vi.fn() }),
  };
});

function CartProbe() {
  const { cart, totalItems, totalPrice, addItem, removeItem, updateQuantity, clearCart } = useCart();
  const product = products[0];

  return (
    <div>
      <output data-testid="item-count">{totalItems}</output>
      <output data-testid="cart-total">{totalPrice}</output>
      <output data-testid="line-count">{cart.length}</output>
      {cart.map((item) => (
        <output data-testid={`line-${item.variantId ?? "base"}`} key={`${item.product.id}-${item.variantId ?? "base"}`}>{item.quantity}</output>
      ))}
      <button type="button" onClick={() => void addItem(product, null)}>افزودن اول</button>
      <button type="button" onClick={() => void addItem(product, null, 2)}>افزودن دو</button>
      <button type="button" onClick={() => void addItem(product, null, 0)}>افزودن صفر</button>
      <button type="button" onClick={() => void addItem(product, null, Number.NaN)}>افزودن نامعتبر</button>
      <button type="button" onClick={() => void addItem({ ...product, price: Number.NaN }, null)}>افزودن قیمت نامعتبر</button>
      <button type="button" onClick={() => void updateQuantity(product.id, null, 4)}>تغییر تعداد</button>
      <button type="button" onClick={() => void updateQuantity(product.id, null, 0)}>حذف با صفر</button>
      <button type="button" onClick={() => void removeItem(product.id, null)}>حذف مستقیم</button>
      <button type="button" onClick={clearCart}>پاک کردن</button>
    </div>
  );
}

function renderCartProbe() {
  return render(
    <SessionProvider>
      <CartProvider>
        <CartProbe />
      </CartProvider>
    </SessionProvider>,
  );
}

beforeEach(() => {
  cleanup();
  localStorage.clear();
});
afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe("CartProvider (guest/local cart)", () => {
  it("adds lines and merges matching variants", async () => {
    renderCartProbe();
    fireEvent.click(screen.getByRole("button", { name: "افزودن اول" }));
    fireEvent.click(screen.getByRole("button", { name: "افزودن دو" }));
    await waitFor(() => expect(screen.getByTestId("line-count")).toHaveTextContent("1"));
    expect(screen.getByTestId("line-base")).toHaveTextContent("3");
    expect(screen.getByTestId("item-count")).toHaveTextContent("3");
  });

  it("keeps quantities and totals accurate and rejects invalid input", async () => {
    renderCartProbe();
    fireEvent.click(screen.getByRole("button", { name: "افزودن اول" }));
    await waitFor(() => expect(screen.getByTestId("cart-total")).toHaveTextContent(String(products[0].price)));
    fireEvent.click(screen.getByRole("button", { name: "تغییر تعداد" }));
    await waitFor(() => expect(screen.getByTestId("item-count")).toHaveTextContent("4"));

    fireEvent.click(screen.getByRole("button", { name: "افزودن صفر" }));
    fireEvent.click(screen.getByRole("button", { name: "افزودن نامعتبر" }));
    fireEvent.click(screen.getByRole("button", { name: "افزودن قیمت نامعتبر" }));
    expect(screen.getByTestId("item-count")).toHaveTextContent("4");

    fireEvent.click(screen.getByRole("button", { name: "حذف با صفر" }));
    await waitFor(() => expect(screen.getByTestId("item-count")).toHaveTextContent("1"));
    fireEvent.click(screen.getByRole("button", { name: "حذف مستقیم" }));
    await waitFor(() => expect(screen.getByTestId("cart-total")).toHaveTextContent("0"));
  });

  it("persists the guest cart across a provider remount", async () => {
    const firstRender = renderCartProbe();
    fireEvent.click(screen.getByRole("button", { name: "افزودن اول" }));
    await waitFor(() => expect(screen.getByTestId("line-count")).toHaveTextContent("1"));
    firstRender.unmount();

    renderCartProbe();
    await waitFor(() => expect(screen.getByTestId("line-count")).toHaveTextContent("1"));
  });

  it("removes individual lines and clears the cart", async () => {
    renderCartProbe();
    fireEvent.click(screen.getByRole("button", { name: "افزودن اول" }));
    await waitFor(() => expect(screen.getByTestId("line-count")).toHaveTextContent("1"));
    fireEvent.click(screen.getByRole("button", { name: "پاک کردن" }));
    await waitFor(() => expect(screen.getByTestId("item-count")).toHaveTextContent("0"));
  });

  it("restores valid persisted data and ignores malformed or outdated data", async () => {
    const item = { product: products[0], selectedColor: null, variantId: null, quantity: 2 };
    localStorage.setItem("nava-eyewear-cart", JSON.stringify([item]));
    renderCartProbe();
    await waitFor(() => expect(screen.getByTestId("item-count")).toHaveTextContent("2"));

    cleanup();
    localStorage.clear();
    localStorage.setItem("nava-eyewear-cart", "not-json");
    renderCartProbe();
    await waitFor(() => expect(screen.getByTestId("item-count")).toHaveTextContent("0"));

    cleanup();
    localStorage.setItem("nava-eyewear-cart", JSON.stringify([{ product: { id: "old", name: "قدیمی" }, quantity: 2 }]));
    renderCartProbe();
    await waitFor(() => expect(screen.getByTestId("item-count")).toHaveTextContent("0"));
  });

  it("merges cart items with the same product and variant", () => {
    const item = { product: products[0], selectedColor: null, variantId: null, quantity: 1 };
    const merged = mergeCartItems([item, { ...item, quantity: 2 }]);
    expect(merged).toHaveLength(1);
    expect(merged[0].quantity).toBe(3);
    expect(calculateSubtotal(merged)).toBe(products[0].price * 3);
  });
});
