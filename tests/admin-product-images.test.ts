// @vitest-environment node

import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

vi.mock("@/lib/woocommerce/client", () => ({
  wcRequest: vi.fn(),
  WcApiError: class WcApiError extends Error {},
}));

vi.mock("@/lib/directus/server", () => ({
  directusRequest: vi.fn(),
  DIRECTUS_URL: "http://directus.test",
}));

import { directusRequest } from "@/lib/directus/server";
import { replaceProductImages } from "@/lib/admin/queries";
import { wcRequest } from "@/lib/woocommerce/client";
import {
  planWooProductImages,
  resolveAdminProductImages,
  type WooProductImageInput,
} from "@/lib/woocommerce/admin/service";
import type { WooImage } from "@/lib/woocommerce/admin/mappers";

const mockWc = vi.mocked(wcRequest);
const mockDirectus = vi.mocked(directusRequest);

const currentImages: WooImage[] = [
  { id: 11, src: "https://cdn.test/a.jpg", alt: "alt-a" },
  { id: 12, src: "https://cdn.test/b.jpg", alt: "alt-b" },
  { id: 13, src: "https://cdn.test/c.jpg", alt: "alt-c" },
];

const ids = (images: { id: number }[]) => images.map((image) => image.id);

/** Build a complete gallery payload from Woo images, preserving alt text. */
function completeGallery(images: WooImage[]): WooProductImageInput[] {
  return images.map((image) => ({ image: String(image.id), alt_text_fa: image.alt ?? null }));
}

beforeEach(() => {
  mockWc.mockReset();
  mockDirectus.mockReset();
});

describe("WooCommerce product image preservation", () => {
  it("preserves every image when only unrelated product fields are saved", () => {
    const plan = planWooProductImages(currentImages, completeGallery(currentImages), []);

    expect(plan.changed).toBe(true);
    if (plan.changed) expect(ids(plan.images)).toEqual([11, 12, 13]);
  });

  it("preserves every image when the image payload is missing", () => {
    // The route only calls the resolver when `images` is an array; an empty
    // array with no removals authorizes no change.
    const plan = planWooProductImages(currentImages, [], []);
    expect(plan.changed).toBe(false);
  });

  it("preserves every image when the payload is an empty array", () => {
    const plan = planWooProductImages(currentImages, [], []);
    expect(plan.changed).toBe(false);
  });

  it("appends a newly uploaded image without removing existing images", () => {
    const plan = planWooProductImages(
      currentImages,
      [...completeGallery(currentImages), { image: "14" }],
      [],
    );

    expect(plan.changed).toBe(true);
    if (plan.changed) expect(ids(plan.images)).toEqual([11, 12, 13, 14]);
  });

  it("removes only the explicitly deleted image", () => {
    const remaining = currentImages.filter((image) => image.id !== 12);
    const plan = planWooProductImages(
      currentImages,
      completeGallery(remaining),
      ["12"],
    );

    expect(plan.changed).toBe(true);
    if (plan.changed) {
      expect(ids(plan.images)).toEqual([11, 13]);
      expect(ids(plan.images)).not.toContain(12);
    }
  });

  it("rejects deletion of an image that belongs to another product", async () => {
    expect(() =>
      planWooProductImages(currentImages, completeGallery(currentImages), ["999"]),
    ).toThrow(/تعلق ندارد/);

    mockWc.mockResolvedValue({ id: 7, images: currentImages });
    await expect(
      resolveAdminProductImages("7", completeGallery(currentImages), ["999"]),
    ).rejects.toThrow(/تعلق ندارد/);
    // The resolver only reads; it never issues a write for a rejected deletion.
    expect(mockWc).toHaveBeenCalledTimes(1);
    expect(mockWc.mock.calls[0][1]?.method ?? "GET").toBe("GET");
  });

  it("persists a reordered gallery", () => {
    const reordered = [currentImages[2], currentImages[0], currentImages[1]];
    const plan = planWooProductImages(currentImages, completeGallery(reordered), []);

    expect(plan.changed).toBe(true);
    if (plan.changed) expect(ids(plan.images)).toEqual([13, 11, 12]);
  });

  it("changes the main image while preserving the rest", () => {
    const reordered = [currentImages[1], currentImages[0], currentImages[2]];
    const plan = planWooProductImages(currentImages, completeGallery(reordered), []);

    expect(plan.changed).toBe(true);
    if (plan.changed) {
      expect(plan.images[0].id).toBe(12);
      expect(ids(plan.images).sort()).toEqual([11, 12, 13]);
    }
  });

  it("preserves images omitted from a partial payload", () => {
    const plan = planWooProductImages(currentImages, [{ image: "11", alt_text_fa: "alt-a" }], []);

    expect(plan.changed).toBe(true);
    if (plan.changed) expect(ids(plan.images)).toEqual([11, 12, 13]);
  });

  it("appends a new image after existing images for a partial payload", () => {
    const plan = planWooProductImages(currentImages, [{ image: "14" }], []);

    expect(plan.changed).toBe(true);
    if (plan.changed) expect(ids(plan.images)).toEqual([11, 12, 13, 14]);
  });

  it("resolving an update performs no write (failed product updates cannot delete images)", async () => {
    mockWc.mockResolvedValue({ id: 7, images: currentImages });

    const result = await resolveAdminProductImages("7", completeGallery(currentImages), []);

    expect(result).toBeDefined();
    expect(mockWc).toHaveBeenCalledTimes(1);
    expect(mockWc.mock.calls[0][1]?.method ?? "GET").toBe("GET");
  });
});

type DirectusImageRow = {
  id: number;
  image: string;
  alt_text_fa?: string | null;
  alt_text_en?: string | null;
  is_main?: boolean | null;
};

const directusRows: DirectusImageRow[] = [
  { id: 1, image: "file-a", is_main: true },
  { id: 2, image: "file-b", is_main: false },
  { id: 3, image: "file-c", is_main: false },
];

type DirectusCall = {
  path: string;
  options: { method?: string; body?: Record<string, unknown> };
};

function directusCalls(): DirectusCall[] {
  return mockDirectus.mock.calls.map(([path, options]) => ({
    path,
    options: (options ?? {}) as DirectusCall["options"],
  }));
}

function callsWithMethod(method: string): DirectusCall[] {
  return directusCalls().filter((call) => (call.options.method ?? "GET") === method);
}

beforeEach(() => {
  mockDirectus.mockResolvedValue({ data: directusRows } as never);
});

describe("Directus product image preservation", () => {
  it("preserves every image for an empty payload with no removals", async () => {
    await replaceProductImages("token", 7, [], []);

    expect(callsWithMethod("DELETE")).toHaveLength(0);
    expect(callsWithMethod("POST")).toHaveLength(0);
  });

  it("appends a new image without deleting omitted images", async () => {
    await replaceProductImages(
      "token",
      7,
      [
        { image: "file-a" },
        { image: "file-b" },
        { image: "file-c" },
        { image: "file-d" },
      ],
      [],
    );

    const posts = callsWithMethod("POST");
    expect(posts).toHaveLength(1);
    expect(posts[0].options.body).toMatchObject({ product_id: 7, image: "file-d" });
    expect(callsWithMethod("DELETE")).toHaveLength(0);
  });

  it("deletes only the explicitly removed image", async () => {
    await replaceProductImages(
      "token",
      7,
      [{ image: "file-a" }, { image: "file-c" }],
      ["file-b"],
    );

    const deletes = callsWithMethod("DELETE");
    expect(deletes).toHaveLength(1);
    expect(deletes[0].path).toBe("/items/product_images/2");
  });

  it("rejects deletion of an image owned by another product", async () => {
    await expect(
      replaceProductImages("token", 7, [{ image: "file-a" }], ["other-product-file"]),
    ).rejects.toThrow(/تعلق ندارد/);

    expect(callsWithMethod("DELETE")).toHaveLength(0);
  });

  it("persists reordering with sort values", async () => {
    await replaceProductImages(
      "token",
      7,
      [{ image: "file-c" }, { image: "file-a" }, { image: "file-b" }],
      [],
    );

    const patches = callsWithMethod("PATCH");
    const sortByPath = new Map(
      patches.map((call) => [call.path, call.options.body?.sort]),
    );
    expect(sortByPath.get("/items/product_images/3")).toBe(1);
    expect(sortByPath.get("/items/product_images/1")).toBe(2);
    expect(sortByPath.get("/items/product_images/2")).toBe(3);
  });

  it("changes the main image while preserving the other rows", async () => {
    await replaceProductImages(
      "token",
      7,
      [{ image: "file-b" }, { image: "file-a" }, { image: "file-c" }],
      [],
    );

    const patches = callsWithMethod("PATCH");
    const mainByPath = new Map(
      patches.map((call) => [call.path, call.options.body?.is_main]),
    );
    expect(mainByPath.get("/items/product_images/2")).toBe(true);
    expect(mainByPath.get("/items/product_images/1")).toBe(false);
    expect(callsWithMethod("DELETE")).toHaveLength(0);
  });

  it("preserves images omitted from a partial payload", async () => {
    await replaceProductImages("token", 7, [{ image: "file-a" }], []);

    expect(callsWithMethod("DELETE")).toHaveLength(0);
    expect(callsWithMethod("POST")).toHaveLength(0);
  });
});