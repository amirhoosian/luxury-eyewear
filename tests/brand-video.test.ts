import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import {
  defaultBrandVideo,
  normalizeBrandVideo,
  validateBrandVideoInput,
} from "@/lib/brand-video";

describe("brand video configuration", () => {
  it("accepts a valid save payload", () => {
    const result = validateBrandVideoInput({
      action: "save",
      enabled: true,
      title: "عنوان",
      description: "توضیح",
      video_url: "https://cdn.example.com/film.mp4",
      poster_url: "https://cdn.example.com/poster.jpg",
    });
    expect(result.ok).toBe(true);
  });

  it("accepts the reset action", () => {
    const result = validateBrandVideoInput({ action: "reset" });
    expect(result.ok).toBe(true);
  });

  it("rejects non-http video URLs", () => {
    const result = validateBrandVideoInput({
      action: "save",
      video_url: "javascript:alert(1)",
    });
    expect(result.ok).toBe(false);
  });

  it("rejects invalid actions", () => {
    const result = validateBrandVideoInput({ action: "delete" });
    expect(result.ok).toBe(false);
  });

  it("normalizes empty settings to the bundled ONYX film", () => {
    const config = normalizeBrandVideo({});
    expect(config.videoUrl).toBe(defaultBrandVideo.videoUrl);
    expect(config.posterUrl).toBe(defaultBrandVideo.posterUrl);
    expect(config.isDefault).toBe(true);
  });

  it("maps custom snake_case settings", () => {
    const config = normalizeBrandVideo({
      enabled: false,
      title: "عنوان سفارشی",
      description: "توضیح سفارشی",
      video_url: "https://cdn.example.com/custom.mp4",
      poster_url: "https://cdn.example.com/custom.jpg",
    });
    expect(config.enabled).toBe(false);
    expect(config.title).toBe("عنوان سفارشی");
    expect(config.videoUrl).toBe("https://cdn.example.com/custom.mp4");
    expect(config.posterUrl).toBe("https://cdn.example.com/custom.jpg");
    expect(config.isDefault).toBe(false);
  });
});