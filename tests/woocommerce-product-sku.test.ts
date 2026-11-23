import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

vi.mock("@/lib/woocommerce/client", () => {
  class WcApiError extends Error {
    readonly status: number;
    readonly code?: string;
    constructor(status: number, message: string, code?: string) {
      super(message);
      this.name = "WcApiError";
      this.status = status;
      this.code = code;
    }
  }
  return { wcRequest: vi.fn(), WcApiError };
});

import { wcRequest } from "@/lib/woocommerce/client";
import { createAdminProduct, updateAdminProduct, type WooProductInput } from "@/lib/woocommerce/admin/service";

const mockWc = vi.mocked(wcRequest);
const actor = { id: "1", email: "owner@example.com", role: "super_admin" as const };

const input: WooProductInput = {
  name: "فریم تست",
  type: "simple",
  status: "draft",
  sku: "TF-1238K-GRY-SMK",
  regular_price: "1000.00",
};

beforeEach(() => {
  mockWc.mockReset();
});

describe("WooCommerce product SKU preflight", () => {
  it.each(["draft", "publish"] as const)(
    "returns a Persian conflict for a trashed product SKU when saving as %s",
    async (status) => {
      // The preflight must catch the trashed product before any write.
      mockWc.mockImplementation((async (path: string, options?: { query?: Record<string, unknown> }) => {
        if (path !== "/products") throw new Error("unexpected path");
        if (options?.query?.status === "trash") return [{ id: 28, name: "تام فورد", status: "trash" }];
        return [];
      }) as never);

      await expect(createAdminProduct(actor, { ...input, status })).rejects.toMatchObject({
        status: 409,
        code: "conflict",
      });
      await expect(createAdminProduct(actor, { ...input, status })).rejects.toThrow(/سطل زباله/);
      expect(mockWc.mock.calls.some(([, options]) => (options as { method?: string })?.method === "POST")).toBe(false);
    },
  );

  it("returns a Persian conflict for an active duplicate SKU", async () => {
    mockWc.mockImplementation((async (path: string, options?: { query?: Record<string, unknown> }) => {
      if (path !== "/products") throw new Error("unexpected path");
      if (options?.query?.status === "trash") return [];
      if (options?.query?.status === "any") return [{ id: 12, name: "محصول موجود", status: "draft" }];
      return [];
    }) as never);

    await expect(createAdminProduct(actor, input)).rejects.toMatchObject({ status: 409, code: "conflict" });
    await expect(createAdminProduct(actor, input)).rejects.toThrow(/قبلاً برای محصول «محصول موجود»/);
    expect(mockWc.mock.calls.some(([, options]) => (options as { method?: string })?.method === "POST")).toBe(false);
  });

  it("creates the product when the SKU is free", async () => {
    mockWc.mockImplementation((async (path: string, options?: { method?: string }) => {
      if (path === "/products" && options?.method === "POST") {
        return { id: 7, name: input.name, sku: input.sku, price: "1000" };
      }
      if (path === "/products") return [];
      throw new Error("unexpected path");
    }) as never);

    await expect(createAdminProduct(actor, input)).resolves.toEqual({ id: 7 });
    const post = mockWc.mock.calls.find(([, options]) => (options as { method?: string })?.method === "POST");
    expect((post?.[1] as { body: WooProductInput }).body.sku).toBe(input.sku);
  });

  it("translates WooCommerce's raw lookup-table error into a Persian conflict", async () => {
    // Use the real WcApiError class shape via a mocked module class.
    const { WcApiError } = await import("@/lib/woocommerce/client");
    mockWc.mockImplementation((async (path: string, options?: { method?: string }) => {
      if (path === "/products" && options?.method === "POST") {
        throw new WcApiError(
          400,
          "The product with SKU (TF-1238K-GRY-SMK) you are trying to insert is already present in the lookup table",
        );
      }
      if (path === "/products") return [];
      throw new Error("unexpected path");
    }) as never);

    await expect(createAdminProduct(actor, input)).rejects.toMatchObject({ status: 409, code: "conflict" });
    await expect(createAdminProduct(actor, input)).rejects.toThrow(/قبلاً استفاده شده است/);
  });

  it("translates the lookup-table error on updates too", async () => {
    const { WcApiError } = await import("@/lib/woocommerce/client");
    mockWc.mockImplementation((async (path: string, options?: { method?: string }) => {
      if (options?.method === "PUT") {
        throw new WcApiError(400, "already present in the lookup table");
      }
      throw new Error("unexpected path");
    }) as never);

    await expect(updateAdminProduct(actor, "7", { sku: input.sku })).rejects.toMatchObject({
      status: 409,
      code: "conflict",
    });
  });
});