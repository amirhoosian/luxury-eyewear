import { beforeEach, describe, expect, it, vi } from "vitest";

const { requestMock } = vi.hoisted(() => ({ requestMock: vi.fn() }));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/woocommerce/storeApi", () => ({
  storeApiRequest: requestMock,
}));

import { listWooProducts, resetWooCurrencyMinorUnitCache } from "@/lib/woocommerce/products";

beforeEach(() => {
  requestMock.mockReset();
  requestMock.mockResolvedValue({ data: [], totalPages: 1, totalItems: 0 });
  resetWooCurrencyMinorUnitCache();
});

describe("WooCommerce catalog filter wiring", () => {
  it("maps search, category, brand, price range, sale, stock, sort and paging to Store API params", async () => {
    // First request learns the Store API currency precision (IRT has 2).
    requestMock
      .mockResolvedValueOnce({ data: [{ prices: { currency_minor_unit: 2 } }], totalPages: 1, totalItems: 1 })
      .mockResolvedValueOnce({ data: [], totalPages: 1, totalItems: 0 });

    await listWooProducts({
      query: "aviator",
      category: "aviator",
      brand: "ray-ban",
      minPrice: 1000,
      maxPrice: 5000,
      sale: true,
      inStock: true,
      sort: "price-asc",
      page: 2,
      perPage: 24,
    });

    expect(requestMock).toHaveBeenCalledTimes(2);
    const [path, options] = requestMock.mock.calls[1] as [string, { query: Record<string, unknown> }];
    expect(path).toBe("/products");
    expect(options.query).toMatchObject({
      search: "aviator",
      category: "aviator",
      brand: "ray-ban",
      min_price: "100000",
      max_price: "500000",
      on_sale: true,
      stock_status: "instock",
      orderby: "price",
      order: "asc",
      page: 2,
      per_page: 24,
    });
  });

  it("uses popularity ordering for the popularity sort", async () => {
    await listWooProducts({ sort: "popularity" });
    const [, options] = requestMock.mock.calls[0] as [string, { query: Record<string, unknown> }];
    expect(options.query.orderby).toBe("popularity");
    expect(options.query.order).toBe("desc");
  });

  it("omits optional filters when they are not set", async () => {
    await listWooProducts({});
    const [, options] = requestMock.mock.calls[0] as [string, { query: Record<string, unknown> }];
    expect(options.query).not.toHaveProperty("min_price");
    expect(options.query).not.toHaveProperty("max_price");
    expect(options.query).not.toHaveProperty("on_sale");
    expect(options.query).not.toHaveProperty("stock_status");
    expect(options.query).toMatchObject({ orderby: "popularity", order: "desc" });
  });
});