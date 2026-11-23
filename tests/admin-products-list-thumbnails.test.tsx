import { cleanup, render, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { AdminProduct, AdminProductImage } from "@/types/admin";

vi.mock("next/image", () => ({
  default: (props: React.ComponentProps<"img"> & { fill?: boolean; priority?: boolean; sizes?: string }) => {
    const { fill, priority, sizes, ...rest } = props;
    void fill;
    void priority;
    void sizes;
    return <span role="img" aria-label={rest.alt ?? ""} data-src={rest.src} />;
  },
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
}));

vi.mock("@/services/admin", () => ({
  listProducts: vi.fn(),
  archiveProduct: vi.fn(),
}));

import { listProducts } from "@/services/admin";
import { AdminToastProvider } from "@/components/admin/ui";
import AdminProductsPage from "@/app/admin/(panel)/products/page";

const mockList = vi.mocked(listProducts);

function image(overrides: Partial<AdminProductImage>): AdminProductImage {
  return {
    id: 1,
    image: null,
    src: null,
    sort: 1,
    alt_text_fa: null,
    alt_text_en: null,
    is_main: true,
    ...overrides,
  };
}

function product(images: AdminProductImage[]): AdminProduct {
  return {
    id: 21,
    slug: "aurora",
    name_fa: "اورورا",
    name_en: null,
    description_fa: null,
    description_en: null,
    sku: "ONYX-21",
    price: "2500000",
    sale_price: null,
    stock_quantity: 3,
    availability: "in_stock",
    is_featured: false,
    status: "published",
    frame_material: null,
    frame_shape: null,
    lens_type: null,
    lens_color: null,
    frame_color: null,
    target_audience: null,
    main_image: null,
    brand_id: null,
    category_id: { id: 1, slug: "sunglasses", name_fa: "عینک آفتابی" },
    images,
    variants: [],
    date_created: "2026-11-20T10:00:00",
  };
}

function renderWith(products: AdminProduct[]) {
  mockList.mockResolvedValue({ products, total: products.length, page: 1, perPage: 20, totalPages: 1 });
  return render(
    <AdminToastProvider>
      <AdminProductsPage />
    </AdminToastProvider>,
  );
}

function thumbnails(container: HTMLElement): string[] {
  return Array.from(container.querySelectorAll("span[data-src]")).map(
    (node) => node.getAttribute("data-src") ?? "",
  );
}

beforeEach(() => {
  mockList.mockReset();
});

afterEach(cleanup);

describe("admin product list thumbnails", () => {
  it("uses the WooCommerce media URL instead of the Directus asset proxy", async () => {
    const { container } = renderWith([
      product([image({ id: 29, image: "29", src: "https://shop.onyxdev.ir/wp-content/uploads/2026/11/frame.png" })]),
    ]);

    await waitFor(() => expect(thumbnails(container)).toContain("https://shop.onyxdev.ir/wp-content/uploads/2026/11/frame.png"));
    expect(thumbnails(container)).not.toContain("/api/assets/29");
  });

  it("keeps the Directus asset proxy for rows that only provide a file id", async () => {
    const { container } = renderWith([product([image({ id: 17, image: "17" })])]);

    await waitFor(() => expect(thumbnails(container)).toContain("/api/assets/17"));
  });

  it("falls back to the placeholder when the product has no image", async () => {
    const { container } = renderWith([product([])]);

    await waitFor(() => expect(thumbnails(container)).toContain("/hero-eyewear-fallback.svg"));
  });
});
