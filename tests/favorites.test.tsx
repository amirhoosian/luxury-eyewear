import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import ProductCard from "@/components/ProductCard";
import FavoritesList from "@/components/favorites/FavoritesList";
import { FavoritesProvider } from "@/context/FavoritesContext";
import { CartProvider } from "@/context/CartContext";
import { SessionProvider } from "@/context/SessionContext";
import { products } from "@/data/products";

vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: React.ComponentProps<"a">) => <a href={href} {...props}>{children}</a>,
}));

vi.mock("next/image", () => ({
  default: (props: React.ComponentProps<"img"> & { fill?: boolean }) => {
    const { fill: fillProp, ...imageProps } = props;
    void fillProp;
    return <span role="img" aria-label={props.alt ?? ""} data-image-src={imageProps.src} />;
  },
}));

function renderCard(product = products[0]) {
  return render(<SessionProvider><FavoritesProvider><CartProvider><ProductCard product={product} /></CartProvider></FavoritesProvider></SessionProvider>);
}

afterEach(cleanup);

describe("favorites", () => {
  it("toggles a product favorite state from the product card", () => {
    renderCard();
    const toggle = screen.getByRole("button", { name: /افزودن سهند مشکی به علاقه‌مندی‌ها/ });
    fireEvent.click(toggle);
    expect(screen.getByRole("button", { name: /حذف سهند مشکی از علاقه‌مندی‌ها/ })).toHaveAttribute("aria-pressed", "true");
    expect(JSON.parse(window.localStorage.getItem("nava-eyewear-favorites") ?? "[]")).toEqual([products[0].id]);
  });

  it("shows saved products and clears the list", async () => {
    window.localStorage.setItem("nava-eyewear-favorites", JSON.stringify([products[0].id]));
    render(<SessionProvider><FavoritesProvider><CartProvider><FavoritesList /></CartProvider></FavoritesProvider></SessionProvider>);
    expect(screen.getByText("سهند مشکی")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "پاک کردن همه" }));
    expect(screen.getByText(/هنوز علاقه‌مندی ندارید/)).toBeInTheDocument();
    expect(window.localStorage.getItem("nava-eyewear-favorites")).toBe("[]");
  });
});
