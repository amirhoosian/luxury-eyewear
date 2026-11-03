// @vitest-environment node

import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CartProvider } from "@/context/CartContext";

describe("server rendering", () => {
  it("renders CartProvider without browser APIs", () => {
    expect(renderToString(<CartProvider><span>محتوا</span></CartProvider>)).toContain("محتوا");
  });
});
