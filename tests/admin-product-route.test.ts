// @vitest-environment node

import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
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
  isWooCommerce: () => true,
}));

vi.mock("@/lib/woocommerce/admin/service", () => ({
  archiveAdminProduct: vi.fn(),
  getAdminProduct: vi.fn(async () => ({ id: 7 })),
  resolveAdminProductImages: vi.fn(async () => undefined),
  updateAdminProduct: vi.fn(async () => ({ id: 7 })),
}));

vi.mock("@/lib/admin/queries", () => ({
  getAdminProduct: vi.fn(async () => ({ id: 7 })),
  replaceProductImages: vi.fn(),
  sanitizeProductPayload: vi.fn((_role: string, fields: Record<string, unknown>) => fields),
}));

vi.mock("@/lib/directus/server", () => ({
  directusRequest: vi.fn(),
  DIRECTUS_URL: "http://directus.test",
}));

import { PATCH } from "@/app/api/admin/products/[id]/route";
import {
  getAdminProduct,
  resolveAdminProductImages,
  updateAdminProduct,
} from "@/lib/woocommerce/admin/service";

const mockResolve = vi.mocked(resolveAdminProductImages);
const mockUpdate = vi.mocked(updateAdminProduct);
const mockGet = vi.mocked(getAdminProduct);

function request(body: unknown): Request {
  return new Request("http://localhost/api/admin/products/7", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

const context = { params: Promise.resolve({ id: "7" }) };

beforeEach(() => {
  mockResolve.mockReset().mockResolvedValue(undefined);
  mockUpdate.mockReset().mockResolvedValue({ id: 7 } as never);
  mockGet.mockReset().mockResolvedValue({ id: 7 } as never);
});

describe("admin product PATCH image contract", () => {
  it("does not touch images when the payload has no image field", async () => {
    await PATCH(request({ name_fa: "نام جدید" }), context);

    expect(mockResolve).not.toHaveBeenCalled();
    expect(mockUpdate).toHaveBeenCalledTimes(1);
    expect(mockUpdate.mock.calls[0][2]).not.toHaveProperty("images");
  });

  it("preserves images for an empty array with no explicit removals", async () => {
    await PATCH(request({ name_fa: "نام جدید", images: [] }), context);

    expect(mockResolve).toHaveBeenCalledWith("7", [], []);
    expect(mockUpdate.mock.calls[0][2]).not.toHaveProperty("images");
  });

  it("forwards explicit image removals for ownership-checked deletion", async () => {
    mockResolve.mockResolvedValue([{ id: 12 }]);

    await PATCH(
      request({ images: [{ image: "11" }], removedImageIds: ["12"] }),
      context,
    );

    expect(mockResolve).toHaveBeenCalledWith("7", [{ image: "11" }], ["12"]);
    expect(mockUpdate.mock.calls[0][2]).toMatchObject({ images: [{ id: 12 }] });
  });

  it("returns an error when the product update fails and issues no separate image write", async () => {
    mockResolve.mockResolvedValue([{ id: 11, alt: "alt" }]);
    mockUpdate.mockRejectedValue(new Error("boom"));

    const response = await PATCH(
      request({ name_fa: "نام", images: [{ image: "11" }], removedImageIds: [] }),
      context,
    );

    expect(response.status).toBe(500);
    expect(mockUpdate).toHaveBeenCalledTimes(1);
    expect(mockGet).not.toHaveBeenCalled();
  });
});