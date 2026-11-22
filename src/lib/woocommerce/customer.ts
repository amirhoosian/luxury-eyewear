import "server-only";

import { wcRequest, WcApiError } from "@/lib/woocommerce/client";
import type { CommerceAddress } from "@/lib/directus/types";
import { validateShippingAddress } from "@/lib/shipping/validation";

type WooAddress = {
  first_name?: string;
  last_name?: string;
  address_1?: string;
  address_2?: string;
  city?: string;
  state?: string;
  postcode?: string;
  country?: string;
  phone?: string;
};

type WooCustomer = {
  id: number;
  email: string;
  first_name?: string;
  last_name?: string;
  shipping?: WooAddress;
  billing?: WooAddress;
  meta_data?: { key: string; value: string }[];
};

const ADDRESS_META_KEY = "onyx_address";

function parseAddressMeta(customer: WooCustomer): Record<string, unknown> {
  const raw = customer.meta_data?.find((entry) => entry.key === ADDRESS_META_KEY)?.value;
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? (parsed as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

export async function getWooCustomer(userId: string): Promise<WooCustomer | null> {
  const id = Number(userId);
  if (!Number.isFinite(id) || id <= 0) return null;
  try {
    return await wcRequest<WooCustomer>(`/customers/${id}`, { revalidate: 0 });
  } catch {
    return null;
  }
}

export function mapCustomerAddress(customer: WooCustomer): CommerceAddress | null {
  const shipping = customer.shipping ?? {};
  const extended = parseAddressMeta(customer);
  const addressLine1 = shipping.address_1 || (typeof extended.address_line1 === "string" ? extended.address_line1 : "");
  const city = shipping.city || (typeof extended.city === "string" ? extended.city : "");
  if (!addressLine1 && !city) return null;
  const recipient =
    [shipping.first_name, shipping.last_name].filter(Boolean).join(" ").trim() ||
    (typeof extended.recipient_name === "string" ? extended.recipient_name : "") ||
    customer.email ||
    "";

  const number = (value: unknown): number | null =>
    typeof value === "number" && Number.isFinite(value) ? value : null;

  return {
    id: 0,
    recipient_name: recipient,
    phone: shipping.phone || (typeof extended.phone === "string" ? extended.phone : ""),
    country: shipping.country || "IR",
    province: shipping.state || (typeof extended.province === "string" ? extended.province : null),
    city,
    neighborhood: typeof extended.neighborhood === "string" ? extended.neighborhood : null,
    address_line1: addressLine1,
    address_line2: shipping.address_2 || (typeof extended.address_line2 === "string" ? extended.address_line2 : null),
    building_number: typeof extended.building_number === "string" ? extended.building_number : null,
    unit_number: typeof extended.unit_number === "string" ? extended.unit_number : null,
    postal_code: shipping.postcode || (typeof extended.postal_code === "string" ? extended.postal_code : ""),
    instructions: typeof extended.instructions === "string" ? extended.instructions : null,
    latitude: number(extended.latitude),
    longitude: number(extended.longitude),
    location_source: (extended.location_source as CommerceAddress["location_source"]) ?? null,
    is_default: true,
  };
}

export async function saveWooCustomerAddress(userId: string, input: unknown): Promise<CommerceAddress> {
  const validation = validateShippingAddress(input);
  if (!validation.ok) {
    const message = Object.values(validation.errors).find(Boolean) ?? "اطلاعات آدرس معتبر نیست.";
    throw new WcApiError(400, message, "validation");
  }

  const address = validation.value;
  const customer = await getWooCustomer(userId);
  if (!customer) throw new WcApiError(404, "حساب کاربری یافت نشد.", "not_found");

  const [firstName, ...rest] = address.recipient_name.trim().split(/\s+/);
  const shipping: WooAddress = {
    first_name: firstName ?? "",
    last_name: rest.join(" "),
    address_1: address.address_line1,
    address_2: address.address_line2 ?? "",
    city: address.city ?? "",
    state: address.province ?? "",
    postcode: address.postal_code ?? "",
    country: address.country ?? "IR",
    phone: address.phone,
  };

  const otherMeta = (customer.meta_data ?? []).filter((entry) => entry.key !== ADDRESS_META_KEY);
  const metaData = [...otherMeta, { key: ADDRESS_META_KEY, value: JSON.stringify(address) }];

  try {
    await wcRequest(`/customers/${customer.id}`, {
      method: "PUT",
      body: { shipping, meta_data: metaData },
    });
  } catch (error) {
    // Some WooCommerce builds reject unknown meta on the customer endpoint.
    // Persist the shipping fields first, then retry meta separately.
    if (!(error instanceof WcApiError) || error.status !== 400) throw error;
    await wcRequest(`/customers/${customer.id}`, { method: "PUT", body: { shipping } });
    await wcRequest(`/customers/${customer.id}`, {
      method: "PUT",
      body: { meta_data: metaData },
    }).catch(() => undefined);
  }

  return {
    id: 0,
    recipient_name: address.recipient_name,
    phone: address.phone,
    country: address.country ?? "IR",
    province: address.province ?? null,
    city: address.city ?? "",
    neighborhood: address.neighborhood ?? null,
    address_line1: address.address_line1,
    address_line2: address.address_line2 ?? null,
    building_number: address.building_number ?? null,
    unit_number: address.unit_number ?? null,
    postal_code: address.postal_code ?? "",
    instructions: address.instructions ?? null,
    latitude: address.latitude ?? null,
    longitude: address.longitude ?? null,
    location_source: address.location_source ?? null,
    is_default: true,
  };
}