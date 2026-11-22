// @vitest-environment node

import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  woo: true,
  ctx: { role: "owner", token: "token", userId: "1", email: "owner@example.com", name: "Owner" },
}));

vi.mock("next/server", () => ({
  NextResponse: {
    json: (body: unknown, init?: { status?: number }) =>
      new Response(JSON.stringify(body), {
        status: init?.status ?? 200,
        headers: { "Content-Type": "application/json" },
      }),
  },
}));

vi.mock("@/lib/admin/routes", () => ({
  guardAdmin: vi.fn(async () => ({ ctx: mocks.ctx })),
  jsonError: (status: number, message: string) =>
    new Response(JSON.stringify({ message }), { status, headers: { "Content-Type": "application/json" } }),
  backendErrorResponse: (error: unknown) =>
    new Response(JSON.stringify({ message: error instanceof Error ? error.message : "error" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    }),
}));

vi.mock("@/lib/woocommerce/env", () => ({
  isWooCommerce: () => mocks.woo,
}));

vi.mock("@/lib/woocommerce/admin/service", () => ({
  createAdminProduct: vi.fn(async () => ({ id: 7 })),
  listAdminProducts: vi.fn(),
}));

vi.mock("@/lib/admin/queries", () => ({
  listAdminProducts: vi.fn(),
  replaceProductImages: vi.fn(async () => undefined),
  sanitizeProductPayload: vi.fn((_role: string, fields: Record<string, unknown>) => fields),
}));

vi.mock("@/lib/directus/server", () => ({
  directusRequest: vi.fn(async () => ({ data: { id: 42 } })),
  DIRECTUS_URL: "http://directus.test",
}));

import { POST } from "@/app/api/admin/products/route";
import { createAdminProduct } from "@/lib/woocommerce/admin/service";
import { replaceProductImages } from "@/lib/admin/queries";

const mockCreate = vi.mocked(createAdminProduct);
const mockReplace = vi.mocked(replaceProductImages);

function request(body: unknown): Request {
  return new Request("http://localhost/api/admin/products", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

const base = { name_fa: "فریم تست", sku: "TEST-1", price: "1000" };

beforeEach(() => {
  mocks.woo = true;
  mockCreate.mockReset().mockResolvedValue({ id: 7 });
  mockReplace.mockReset().mockResolvedValue(undefined);
});

describe("admin product creation image contract", () => {
  it("attaches submitted images when creating a WooCommerce product", async () => {
    await POST(request({ ...base, images: [{ image: "11" }, { image: "12", alt_text_fa: "alt" }] }));

    expect(mockCreate).toHaveBeenCalledTimes(1);
    expect(mockCreate.mock.calls[0][1]).toMatchObject({
      images: [{ id: 11 }, { id: 12, alt: "alt" }],
    });
  });

  it("does not send an image field when none are submitted", async () => {
    await POST(request(base));

    expect(mockCreate.mock.calls[0][1]).not.toHaveProperty("images");
  });

  it("persists images after creating a Directus product", async () => {
    mocks.woo = false;

    await POST(request({ ...base, images: [{ image: "file-a", alt_text_fa: "alt-a" }] }));

    expect(mockReplace).toHaveBeenCalledWith("token", 42, [{ image: "file-a", alt_text_fa: "alt-a" }], []);
  });
});