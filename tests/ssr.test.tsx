// @vitest-environment node

import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CartProvider } from "@/context/CartContext";
import { SessionProvider } from "@/context/SessionContext";

describe("server rendering", () => {
  it("renders CartProvider without browser APIs", () => {
    expect(renderToString(<SessionProvider><CartProvider><span>محتوا</span></CartProvider></SessionProvider>)).toContain("محتوا");
  });
});
