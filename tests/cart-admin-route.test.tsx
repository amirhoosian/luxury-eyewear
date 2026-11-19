import { cleanup, render, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CartProvider } from "@/context/CartContext";

vi.mock("@/context/SessionContext", () => ({
  useSession: () => ({
    user: { id: "staff-1", email: "owner@example.com", firstName: "Owner", lastName: "" },
    status: "authenticated",
    signIn: vi.fn(),
    signOut: vi.fn(),
    reload: vi.fn(),
  }),
}));

function Probe() {
  return <p>محتوای صفحه</p>;
}

const setPathname = (path: string) => window.history.replaceState({}, "", path);

describe("CartProvider route guard", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.stubGlobal("fetch", vi.fn(async () => ({ ok: false, json: async () => ({}) })));
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    localStorage.clear();
    setPathname("/");
  });

  it("does not request the customer cart for an authenticated admin session", async () => {
    setPathname("/admin/products");

    render(<CartProvider><Probe /></CartProvider>);

    await new Promise((resolve) => setTimeout(resolve, 40));
    expect(globalThis.fetch).not.toHaveBeenCalled();
  });

  it("still requests the customer cart on storefront routes", async () => {
    setPathname("/products");

    render(<CartProvider><Probe /></CartProvider>);

    await waitFor(() =>
      expect(globalThis.fetch).toHaveBeenCalledWith("/api/commerce/cart", expect.anything()),
    );
  });
});
