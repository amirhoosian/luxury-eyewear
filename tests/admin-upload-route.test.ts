// @vitest-environment node

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const guardAdmin = vi.fn();
const uploadMedia = vi.fn();
const readSessionToken = vi.fn();
const isWooCommerce = vi.fn(() => true);

vi.mock("@/lib/admin/routes", () => ({
  guardAdmin: (...args: unknown[]) => guardAdmin(...args),
  jsonError: (status: number, message: string) =>
    new Response(JSON.stringify({ message }), {
      status,
      headers: { "content-type": "application/json" },
    }),
  backendErrorResponse: (error: unknown) =>
    new Response(JSON.stringify({ message: error instanceof Error ? error.message : "error" }), {
      status: 502,
      headers: { "content-type": "application/json" },
    }),
}));

vi.mock("@/lib/woocommerce/env", () => ({
  isWooCommerce: () => isWooCommerce(),
}));

vi.mock("@/lib/woocommerce/admin/service", () => ({
  uploadMedia: (...args: unknown[]) => uploadMedia(...args),
}));

vi.mock("@/lib/woocommerce/session", () => ({
  readSessionToken: () => readSessionToken(),
}));

vi.mock("@/lib/directus/server", () => ({
  DIRECTUS_URL: "",
  directusRequest: vi.fn(),
}));

import { POST } from "@/app/api/admin/uploads/route";

function uploadRequest(file: File): Request {
  const form = new FormData();
  form.set("file", file);
  return new Request("http://localhost/api/admin/uploads", { method: "POST", body: form });
}

function png(name = "frame.png"): File {
  return new File(["fake-image"], name, { type: "image/png" });
}

beforeEach(() => {
  guardAdmin.mockReset();
  uploadMedia.mockReset();
  readSessionToken.mockReset();
  isWooCommerce.mockReset();
  isWooCommerce.mockReturnValue(true);
});

afterEach(() => {
  vi.clearAllMocks();
});

describe("admin upload route", () => {
  it("returns the guard error for an unauthenticated request", async () => {
    guardAdmin.mockResolvedValue({
      error: new Response(JSON.stringify({ message: "unauthorized" }), { status: 401 }),
    });

    const response = await POST(uploadRequest(png()));

    expect(response.status).toBe(401);
    expect(uploadMedia).not.toHaveBeenCalled();
  });

  it("rejects an authenticated request with no session token", async () => {
    guardAdmin.mockResolvedValue({ ctx: { role: "owner" } });
    readSessionToken.mockResolvedValue(null);

    const response = await POST(uploadRequest(png()));

    expect(response.status).toBe(401);
    expect(uploadMedia).not.toHaveBeenCalled();
  });

  it("rejects a disallowed file type before calling WordPress", async () => {
    guardAdmin.mockResolvedValue({ ctx: { role: "owner" } });
    readSessionToken.mockResolvedValue("admin-jwt");

    const response = await POST(uploadRequest(new File(["x"], "notes.txt", { type: "text/plain" })));

    expect(response.status).toBe(400);
    expect(uploadMedia).not.toHaveBeenCalled();
  });

  it("rejects an image larger than 8 MB before calling WordPress", async () => {
    guardAdmin.mockResolvedValue({ ctx: { role: "owner" } });
    readSessionToken.mockResolvedValue("admin-jwt");

    const oversized = new File([new Uint8Array(8 * 1024 * 1024 + 1)], "big.png", { type: "image/png" });
    const response = await POST(uploadRequest(oversized));

    expect(response.status).toBe(400);
    expect(uploadMedia).not.toHaveBeenCalled();
  });

  it("uploads with the admin session token and returns the media id and URL", async () => {
    guardAdmin.mockResolvedValue({ ctx: { role: "owner" } });
    readSessionToken.mockResolvedValue("admin-jwt");
    uploadMedia.mockResolvedValue({ id: 42, src: "http://wordpress/wp-content/uploads/frame.png" });

    const file = png();
    const response = await POST(uploadRequest(file));
    const body = (await response.json()) as { fileId: string; url: string };

    expect(response.status).toBe(200);
    expect(uploadMedia).toHaveBeenCalledTimes(1);
    const [calledFile, calledToken] = uploadMedia.mock.calls[0] as [File, string];
    expect(calledFile.name).toBe(file.name);
    expect(calledToken).toBe("admin-jwt");
    expect(body).toEqual({
      fileId: "42",
      url: "http://wordpress/wp-content/uploads/frame.png",
    });
  });
});
