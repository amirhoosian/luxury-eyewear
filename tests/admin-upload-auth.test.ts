// @vitest-environment node

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

vi.mock("@/lib/woocommerce/env", () => ({
  wordpressInternalUrl: () => "http://wordpress",
  wordpressPublicUrl: () => "http://wordpress",
  wcCredentials: () => ({ consumerKey: "ck_test", consumerSecret: "cs_test" }),
  wcApiBase: () => "http://wordpress/wp-json/wc/v3",
  isWooCommerce: () => true,
  backendName: () => "woocommerce",
}));

import { uploadMedia } from "@/lib/woocommerce/admin/service";

const mockFetch = vi.fn();

function image(): File {
  return new File(["fake-image"], "frame.png", { type: "image/png" });
}

beforeEach(() => {
  mockFetch.mockReset();
  vi.stubGlobal("fetch", mockFetch);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("WordPress media upload authentication", () => {
  it("uses the admin session JWT as a Bearer token", async () => {
    mockFetch.mockResolvedValue({
      ok: true,
      json: async () => ({ id: 42, source_url: "http://wordpress/wp-content/uploads/frame.png" }),
    } as Response);

    const result = await uploadMedia(image(), "admin-jwt");

    expect(result).toEqual({ id: 42, src: "http://wordpress/wp-content/uploads/frame.png" });
    expect(mockFetch).toHaveBeenCalledTimes(1);

    const [url, init] = mockFetch.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("http://wordpress/wp-json/wp/v2/media");
    expect(init.method).toBe("POST");
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer admin-jwt");
    expect((init.headers as Record<string, string>).Authorization).not.toContain("Basic");
    expect(init.body).toBeInstanceOf(FormData);
  });

  it("surfaces the WordPress error message when the upload is rejected", async () => {
    mockFetch.mockResolvedValue({
      ok: false,
      status: 401,
      json: async () => ({ message: "WordPress rejected the upload" }),
    } as Response);

    await expect(uploadMedia(image(), "bad-token")).rejects.toThrow("WordPress rejected the upload");
  });

  it("reports a generic upload failure when WordPress is unreachable", async () => {
    mockFetch.mockRejectedValue(new Error("network down"));

    await expect(uploadMedia(image(), "admin-jwt")).rejects.toThrow("آپلود فایل ناموفق بود.");
  });
});