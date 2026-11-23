import "server-only";

import { wcRequest, WcApiError } from "@/lib/woocommerce/client";
import type { CommerceAddress } from "@/lib/directus/types";
import { validateShippingAddress } from "@/lib/shipping/validation";
import {
  ADDRESS_STORE_KEY,
  LEGACY_ADDRESS_KEY,
  deleteAddress as deleteFromStore,
  readAddressStore,
  setDefaultAddress as setDefaultInStore,
  toShippingAddress,
  upsertAddress,
  writeAddressStore,
} from "./address-store";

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

export type WooCustomer = {
  id: number;
  email: string;
  first_name?: string;
  last_name?: string;
  shipping?: WooAddress;
  billing?: WooAddress;
  meta_data?: { key: string; value: unknown }[];
};

function metaValue(customer: WooCustomer, key: string): unknown {
  return customer.meta_data?.find((entry) => entry.key === key)?.value;
}

/** Native shipping fields → an address, used before the first saved book. */
function addressFromShipping(customer: WooCustomer): CommerceAddress | null {
  const shipping = customer.shipping ?? {};
  const addressLine1 = (shipping.address_1 ?? "").trim();
  const city = (shipping.city ?? "").trim();
  if (!addressLine1 && !city) return null;
  const recipient = [shipping.first_name, shipping.last_name].filter(Boolean).join(" ").trim() || customer.email || "";
  return {
    id: 1,
    recipient_name: recipient,
    phone: shipping.phone ?? "",
    country: shipping.country || "IR",
    province: shipping.state || null,
    city,
    neighborhood: null,
    address_line1: addressLine1,
    address_line2: shipping.address_2 || null,
    building_number: null,
    unit_number: null,
    postal_code: shipping.postcode ?? "",
    instructions: null,
    latitude: null,
    longitude: null,
    location_source: null,
    is_default: true,
  };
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

export function loadCustomerAddresses(customer: WooCustomer): CommerceAddress[] {
  const rawStore = metaValue(customer, ADDRESS_STORE_KEY);
  const hasStore = rawStore !== undefined && rawStore !== null && rawStore !== "";
  if (hasStore) {
    // An existing (even empty) address book is authoritative. Falling back to
    // the native shipping mirror would resurrect a deleted last address.
    return readAddressStore(rawStore);
  }
  const stored = readAddressStore(null, metaValue(customer, LEGACY_ADDRESS_KEY));
  if (stored.length > 0) return stored;
  const fallback = addressFromShipping(customer);
  return fallback ? [fallback] : [];
}

/** Backwards-compatible single-address mapper (used by legacy callers). */
export function mapCustomerAddress(customer: WooCustomer): CommerceAddress | null {
  return loadCustomerAddresses(customer)[0] ?? null;
}

export async function getWooCustomerAddresses(userId: string): Promise<CommerceAddress[]> {
  const customer = await getWooCustomer(userId);
  if (!customer) throw new WcApiError(404, "حساب کاربری یافت نشد.", "not_found");
  return loadCustomerAddresses(customer);
}

function toWooShipping(address: CommerceAddress): WooAddress {
  const [firstName, ...rest] = address.recipient_name.trim().split(/\s+/);
  return {
    first_name: firstName ?? "",
    last_name: rest.join(" "),
    address_1: address.address_line1,
    address_2: address.address_line2 ?? "",
    city: address.city,
    state: address.province ?? "",
    postcode: address.postal_code,
    country: address.country || "IR",
    phone: address.phone,
  };
}

async function persistCustomerAddresses(customerId: number, addresses: CommerceAddress[]): Promise<void> {
  const primary = addresses.find((address) => address.is_default) ?? addresses[0] ?? null;
  const shipping = primary ? toWooShipping(primary) : undefined;
  const meta = [{ key: ADDRESS_STORE_KEY, value: JSON.stringify(writeAddressStore(addresses)) }];

  try {
    await wcRequest(`/customers/${customerId}`, {
      method: "PUT",
      body: { ...(shipping ? { shipping } : {}), meta_data: meta },
    });
  } catch (error) {
    // Some WooCommerce builds reject unknown meta on the customer endpoint.
    // Persist the native shipping fields first, then retry meta separately.
    if (!(error instanceof WcApiError) || error.status !== 400) throw error;
    if (shipping) await wcRequest(`/customers/${customerId}`, { method: "PUT", body: { shipping } });
    await wcRequest(`/customers/${customerId}`, { method: "PUT", body: { meta_data: meta } });
  }
}

export async function saveWooCustomerAddress(
  userId: string,
  input: unknown,
  addressId?: number | null,
): Promise<{ address: CommerceAddress; addresses: CommerceAddress[] }> {
  const validation = validateShippingAddress(input);
  if (!validation.ok) {
    const message = Object.values(validation.errors).find(Boolean) ?? "اطلاعات آدرس معتبر نیست.";
    throw new WcApiError(400, message, "validation");
  }

  const customer = await getWooCustomer(userId);
  if (!customer) throw new WcApiError(404, "حساب کاربری یافت نشد.", "not_found");

  const result = upsertAddress(loadCustomerAddresses(customer), validation.value, addressId);
  if (!result.ok) throw new WcApiError(404, "آدرس موردنظر پیدا نشد.", "not_found");

  await persistCustomerAddresses(customer.id, result.addresses);
  return { address: result.address, addresses: result.addresses };
}

export async function deleteWooCustomerAddress(userId: string, addressId: number): Promise<CommerceAddress[]> {
  const customer = await getWooCustomer(userId);
  if (!customer) throw new WcApiError(404, "حساب کاربری یافت نشد.", "not_found");
  const addresses = loadCustomerAddresses(customer);
  if (!addresses.some((address) => address.id === addressId)) {
    throw new WcApiError(404, "آدرس موردنظر پیدا نشد.", "not_found");
  }
  const next = deleteFromStore(addresses, addressId);
  await persistCustomerAddresses(customer.id, next);
  return next;
}

export async function setDefaultWooCustomerAddress(userId: string, addressId: number): Promise<CommerceAddress[]> {
  const customer = await getWooCustomer(userId);
  if (!customer) throw new WcApiError(404, "حساب کاربری یافت نشد.", "not_found");
  const addresses = loadCustomerAddresses(customer);
  if (!addresses.some((address) => address.id === addressId)) {
    throw new WcApiError(404, "آدرس موردنظر پیدا نشد.", "not_found");
  }
  const next = setDefaultInStore(addresses, addressId);
  await persistCustomerAddresses(customer.id, next);
  return next;
}

/**
 * Resolve the checkout address from the customer's own address book. Checkout
 * never trusts a client-supplied shipping object for ownership.
 */
export async function resolveWooCustomerAddress(
  userId: string,
  addressId: number,
): Promise<CommerceAddress | null> {
  if (!Number.isSafeInteger(addressId) || addressId <= 0) return null;
  const customer = await getWooCustomer(userId);
  if (!customer) return null;
  return loadCustomerAddresses(customer).find((address) => address.id === addressId) ?? null;
}

export { toShippingAddress };
