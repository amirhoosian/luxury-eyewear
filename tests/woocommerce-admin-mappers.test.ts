// @vitest-environment node

import { describe, expect, it } from "vitest";
import {
  mapAdminCustomer,
  mapAdminDiscount,
  mapAdminOrder,
  mapAdminProduct,
  mapAdminTerm,
} from "@/lib/woocommerce/admin/mappers";
import type { WooCoupon, WooCustomer, WooOrder, WooProduct } from "@/lib/woocommerce/admin/mappers";

const product: WooProduct = {
  id: 7,
  name: "Ray-Ban Aviator",
  slug: "ray-ban-aviator",
  type: "simple",
  status: "publish",
  featured: true,
  sku: "RB-AV-1",
  price: "5200000",
  regular_price: "6000000",
  sale_price: "5200000",
  stock_status: "instock",
  stock_quantity: 12,
  manage_stock: true,
  total_sales: 34,
  categories: [{ id: 1, name: "Aviator", slug: "aviator", count: 3 }],
  brands: [{ id: 2, name: "Ray-Ban", slug: "ray-ban" }],
  images: [{ id: 11, src: "https://shop.example/a.jpg", alt: "front" }],
  attributes: [
    { id: 1, name: "frame_material", options: ["فلز"] },
    { id: 2, name: "uv_protection", options: ["UV400"] },
  ],
};

describe("woocommerce admin product mapping", () => {
  it("maps a Woo product into the AdminProduct shape the dashboard renders", () => {
    const mapped = mapAdminProduct(product);
    expect(mapped.id).toBe(7);
    expect(mapped.name_fa).toBe("Ray-Ban Aviator");
    expect(mapped.price).toBe("5200000");
    expect(mapped.sale_price).toBe("5200000");
    expect(mapped.status).toBe("published");
    expect(mapped.availability).toBe("in_stock");
    expect(mapped.manage_stock).toBe(true);
    expect(mapped.total_sales).toBe(34);
    expect(mapped.category_id).toEqual({ id: 1, slug: "aviator", name_fa: "Aviator" });
    expect(mapped.brand_id).toEqual({ id: 2, slug: "ray-ban", name_fa: "Ray-Ban" });
    expect(mapped.images[0].image).toBe("11");
    expect(mapped.images[0].src).toBe("https://shop.example/a.jpg");
    expect(mapped.frame_material).toBe("فلز");
    expect(mapped.uv_protection).toBe("UV400");
  });
});

describe("woocommerce admin order mapping", () => {
  it("maps a Woo order into AdminOrder with customer and line items", () => {
    const order: WooOrder = {
      id: 100,
      number: "1042",
      status: "processing",
      currency: "IRT",
      total: "10400000",
      subtotal: "10000000",
      discount_total: "0",
      shipping_total: "400000",
      customer_id: 9,
      billing: { first_name: "Sara", last_name: "Ahmadi", email: "sara@example.com", phone: "09120000000", city: "تهران" },
      line_items: [{ id: 1, name: "Ray-Ban Aviator", product_id: 7, quantity: 2, sku: "RB-AV-1", price: 5200000, total: "10400000" }],
      coupon_lines: [{ code: "WELCOME" }],
      shipping_lines: [{ method_title: "پست پیشتاز" }],
      date_created: "2026-11-01T10:00:00",
    };
    const mapped = mapAdminOrder(order);
    expect(mapped.id).toBe(100);
    expect(mapped.order_number).toBe("#1042");
    expect(mapped.status).toBe("processing");
    expect(mapped.total).toBe("10400000");
    expect(mapped.customer?.name).toBe("Sara Ahmadi");
    expect(mapped.discount_code).toBe("WELCOME");
    expect(mapped.items?.[0].product_name_fa).toBe("Ray-Ban Aviator");
  });
});

describe("woocommerce admin customer & coupon mapping", () => {
  it("maps a customer with totals and billing", () => {
    const customer: WooCustomer = {
      id: 9,
      first_name: "Sara",
      last_name: "Ahmadi",
      email: "sara@example.com",
      orders_count: 3,
      total_spent: "25000000",
      billing: { phone: "09120000000", city: "تهران", address_1: "خیابان اصلی", postcode: "1234567890" },
    };
    const mapped = mapAdminCustomer(customer);
    expect(mapped.id).toBe(9);
    expect(mapped.email).toBe("sara@example.com");
    expect(mapped.ordersCount).toBe(3);
    expect(mapped.totalSpent).toBe("25000000");
  });

  it("maps a percent coupon to the admin discount type", () => {
    const coupon: WooCoupon = {
      id: 5,
      code: "WELCOME10",
      amount: "10",
      discount_type: "percent",
      usage_count: 12,
    };
    const mapped = mapAdminDiscount(coupon);
    expect(mapped.code).toBe("WELCOME10");
    expect(mapped.discount_type).toBe("percentage");
    expect(mapped.value).toBe("10");
  });
});

describe("woocommerce admin term mapping", () => {
  it("maps a product category term with product count", () => {
    const mapped = mapAdminTerm({ id: 3, name: "Wayfarer", slug: "wayfarer", count: 4 });
    expect(mapped).toEqual({ id: 3, slug: "wayfarer", name_fa: "Wayfarer", name_en: null, status: "published", productCount: 4 });
  });
});