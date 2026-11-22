import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

vi.mock("@/lib/woocommerce/shipping-meta", () => ({
  getShippingMeta: vi.fn(),
  saveShippingMeta: vi.fn(),
}));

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
import { getShippingMeta, saveShippingMeta } from "@/lib/woocommerce/shipping-meta";
import {
  createShippingMethod,
  deleteShippingMethod,
  listShippingZones,
  seedDefaultShippingMethods,
  updateShippingMethod,
} from "@/lib/woocommerce/shipping";

type WooMethod = {
  id: number;
  method_id: string;
  method_title: string;
  enabled?: boolean;
  order?: number;
  settings?: Record<string, { value?: string }>;
};

type Zone = { id: number; name: string; order: number };

let zones: Zone[];
let methods: Record<number, WooMethod[]>;
let nextId: number;
let calls: { path: string; method: string; body?: unknown }[];

const mockWc = vi.mocked(wcRequest);

beforeEach(() => {
  zones = [];
  methods = {
    0: [
      {
        id: 10,
        method_id: "flat_rate",
        method_title: "پست",
        enabled: true,
        settings: {
          title: { value: "پست" },
          cost: { value: "50000" },
          onyx_active: { value: "1" },
          onyx_sort: { value: "2" },
        },
      },
    ],
  };
  nextId = 100;
  calls = [];
  mockWc.mockReset();
  vi.mocked(getShippingMeta).mockReset().mockResolvedValue({});
  vi.mocked(saveShippingMeta).mockReset().mockResolvedValue(undefined);
  mockWc.mockImplementation((async (path: string, options: { method?: string; body?: unknown } = {}) => {
    const method = options.method ?? "GET";
    calls.push({ path, method, body: options.body });
    const body = (options.body ?? {}) as Record<string, unknown>;

    if (path === "/shipping/zones" && method === "GET") return zones;
    if (path === "/shipping/zones" && method === "POST") {
      const zone: Zone = { id: 5, name: String(body.name ?? "ایران"), order: Number(body.order ?? 1) };
      zones.push(zone);
      methods[zone.id] = [];
      return zone;
    }

    const locationMatch = path.match(/^\/shipping\/zones\/(\d+)\/locations$/);
    if (locationMatch) {
      if (method === "GET") return [];
      if (method === "POST") return { code: body.code, type: body.type };
      return {};
    }

    const methodMatch = path.match(/^\/shipping\/zones\/(\d+)\/methods(?:\/(\d+))?$/);
    if (methodMatch) {
      const zoneId = Number(methodMatch[1]);
      const methodId = methodMatch[2] ? Number(methodMatch[2]) : null;
      if (method === "GET" && methodId === null) return methods[zoneId] ?? [];
      if (method === "POST" && methodId === null) {
        const created: WooMethod = {
          id: nextId++,
          method_id: String(body.method_id ?? "flat_rate"),
          method_title: String(body.method_title ?? ""),
          enabled: true,
          order: typeof body.order === 'number' ? body.order : 0,
          settings: (body.settings ?? {}) as Record<string, { value?: string }>,
        };
        methods[zoneId] = [...(methods[zoneId] ?? []), created];
        return created;
      }
      if (method === "PUT" && methodId !== null) {
        const current = (methods[zoneId] ?? []).find((entry) => entry.id === methodId);
        if (!current) throw Object.assign(new Error("not found"), { status: 404 });
        if (typeof body.enabled === "boolean") current.enabled = body.enabled;
        if (typeof body.order === 'number') current.order = body.order;
        if (body.settings) current.settings = body.settings as Record<string, { value?: string }>;
        return current;
      }
      if (method === "DELETE" && methodId !== null) {
        methods[zoneId] = (methods[zoneId] ?? []).filter((entry) => entry.id !== methodId);
        return {};
      }
    }

    throw new Error(`unexpected ${method} ${path}`);
  }) as never);
});

describe("WooCommerce shipping service", () => {
  it("lists zones and maps extended settings", async () => {
    const zonesResult = await listShippingZones();
    expect(zonesResult).toHaveLength(1);
    expect(zonesResult[0].id).toBe(0);
    expect(zonesResult[0].methods).toHaveLength(1);
    const method = zonesResult[0].methods[0];
    expect(method.name_fa).toBe("پست");
    expect(method.cost).toBe("50000");
    expect(method.active).toBe(true);
    expect(method.sort_order).toBe(2);
  });

  it("creates a method with WooCommerce-shaped settings", async () => {
    const created = await createShippingMethod({
      zone_id: 0,
      method_id: "flat_rate",
      name_fa: "پیک",
      cost: "100000",
      active: true,
      default: false,
      sort_order: 1,
      description: "پیک شهری",
      estimated_days: "۲ روز",
    });
    expect(created.zone_id).toBe(0);
    const post = calls.find((call) => call.method === "POST" && call.path === "/shipping/zones/0/methods");
    expect(post).toBeTruthy();
    const body = post?.body as { method_title: string; settings: Record<string, string>; order?: number };
    expect(body.method_title).toBe("پیک");
    expect(body.settings.cost).toBe("100000");
    expect(body.order).toBe(1);
    expect(methods[0]).toHaveLength(2);
  });

  it("updates a method and preserves unspecified fields", async () => {
    await updateShippingMethod(0, 10, { active: false });
    const put = calls.find((call) => call.method === "PUT");
    const body = put?.body as { enabled: boolean; settings: Record<string, { value: string }> };
    expect(body.enabled).toBe(false);
    expect(body.settings.title).toBe("پست");
  });

  it("refuses to delete a default method", async () => {
    methods[0][0].settings = {
      ...methods[0][0].settings,
      onyx_default: { value: "1" },
    };
    await expect(deleteShippingMethod(0, 10)).rejects.toMatchObject({ status: 409 });
  });

  it("refuses to delete the last active method", async () => {
    methods[0][0].settings = {
      ...methods[0][0].settings,
      onyx_default: { value: "0" },
    };
    await expect(deleteShippingMethod(0, 10)).rejects.toMatchObject({ status: 409 });
  });

  it("deletes a safe, non-default method when another active method exists", async () => {
    methods[0][0].settings = {
      ...methods[0][0].settings,
      onyx_default: { value: "0" },
    };
    methods[0].push({
      id: 11,
      method_id: "flat_rate",
      method_title: "پیک",
      enabled: true,
      settings: { title: { value: "پیک" }, cost: { value: "100000" }, onyx_active: { value: "1" } },
    });
    await expect(deleteShippingMethod(0, 10)).resolves.toMatchObject({ deleted: true });
    expect(methods[0].some((entry) => entry.id === 10)).toBe(false);
  });

  it("maps extended ONYX metadata from the mu-plugin option", async () => {
    vi.mocked(getShippingMeta).mockResolvedValue({
      '10': {
        description: 'تحویل با پست پیشتاز',
        estimated_days: '۲ تا ۳ روز',
        free_shipping_threshold: '500000',
        regions: ['تهران', 'کرج'],
        is_default: true,
      },
    });
    const zonesResult = await listShippingZones();
    const method = zonesResult[0].methods.find((entry) => entry.id === 10);
    expect(method).toMatchObject({
      description: 'تحویل با پست پیشتاز',
      estimated_days: '۲ تا ۳ روز',
      free_shipping_threshold: '500000',
      regions: ['تهران', 'کرج'],
      is_default: true,
    });
  });

  it("seeds postal and courier methods once, then skips", async () => {
    methods = { 0: [] };
    const first = await seedDefaultShippingMethods();
    expect(first.skipped).toBe(false);
    expect(first.created).toBe(2);
    expect(first.names).toEqual(["ارسال با پست", "ارسال با پیک"]);
    expect(methods[5]).toHaveLength(2);

    const second = await seedDefaultShippingMethods();
    expect(second.skipped).toBe(true);
    expect(second.created).toBe(0);
  });
});