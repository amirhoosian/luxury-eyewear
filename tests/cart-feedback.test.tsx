import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CartProvider, useCart } from "@/context/CartContext";
import { products } from "@/data/products";

vi.mock("@/context/SessionContext", () => ({
  useSession: () => ({ user: null, status: "guest", signIn: vi.fn(), signOut: vi.fn(), reload: vi.fn() }),
}));

function FeedbackProbe() {
  const { feedback, dismissFeedback, addItem, clearCart } = useCart();
  return (
    <div>
      <output data-testid="feedback">{feedback?.text ?? ""}</output>
      <button type="button" onClick={() => void addItem(products[0], null)}>افزودن</button>
      <button type="button" onClick={() => void clearCart()}>پاک کردن</button>
      <button type="button" onClick={dismissFeedback}>بستن</button>
    </div>
  );
}

const feedbackText = () => screen.getByTestId("feedback").textContent;

describe("CartProvider feedback", () => {
  beforeEach(() => {
    cleanup();
    localStorage.clear();
  });

  afterEach(() => {
    cleanup();
    localStorage.clear();
  });

  it("reports a successful cart action after the local cart is updated", async () => {
    render(<CartProvider><FeedbackProbe /></CartProvider>);

    expect(feedbackText()).toBe("");

    fireEvent.click(screen.getByRole("button", { name: "افزودن" }));
    await waitFor(() => expect(feedbackText()).toBe("به سبد خرید اضافه شد."));

    fireEvent.click(screen.getByRole("button", { name: "پاک کردن" }));
    await waitFor(() => expect(feedbackText()).toBe("سبد خرید خالی شد."));

    fireEvent.click(screen.getByRole("button", { name: "بستن" }));
    await waitFor(() => expect(feedbackText()).toBe(""));
  });
});
