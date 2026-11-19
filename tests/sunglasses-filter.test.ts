// @vitest-environment node

import { describe, expect, it } from "vitest";
import { isSunglassesCategory } from "@/lib/woocommerce/categories";

describe("sunglasses-only category guard", () => {
  it("accepts sunglass-style categories", () => {
    for (const slug of ["aviator", "wayfarer", "round", "cat-eye", "oversized", "square", "rectangle", "sport", "shield"]) {
      expect(isSunglassesCategory({ slug, name: slug })).toBe(true);
    }
  });

  it("rejects optical / prescription categories by slug", () => {
    for (const slug of ["optical", "prescription", "eyeglasses", "glasses", "reading", "rx", "optik"]) {
      expect(isSunglassesCategory({ slug, name: "anything" })).toBe(false);
    }
  });

  it("rejects optical categories by (localized) name", () => {
    expect(isSunglassesCategory({ slug: "x", name: "عینک طبی" })).toBe(false);
    expect(isSunglassesCategory({ slug: "x", name: "Reading Glasses" })).toBe(false);
  });
});