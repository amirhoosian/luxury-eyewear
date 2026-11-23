import type { CommerceAddress } from "@/lib/directus/types";
import type { ShippingAddress } from "@/lib/shipping/types";

/**
 * Pure, persistence-agnostic customer address book.
 *
 * The WooCommerce customer keeps ONE shipping address. ONYX therefore stores a
 * versioned address book in the `onyx_addresses` customer meta and mirrors the
 * default entry into the native shipping fields. This module only handles the
 * data shape (parse, dedupe, create/update/delete), so it can be unit-tested
 * without WordPress.
 */

export const ADDRESS_STORE_KEY = "onyx_addresses";
export const LEGACY_ADDRESS_KEY = "onyx_address";
export const ADDRESS_STORE_VERSION = 1;

export type AddressStoreEnvelope = {
  version: number;
  addresses: CommerceAddress[];
};

function text(value: unknown): string {
  if (typeof value === "string") return value.trim();
  if (value === null || value === undefined) return "";
  return String(value).trim();
}

function nullableText(value: unknown): string | null {
  const normalized = text(value);
  return normalized || null;
}

function coordinate(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const parsed = typeof value === "number" ? value : Number(String(value).replace(",", "."));
  return Number.isFinite(parsed) ? parsed : null;
}

function locationSource(value: unknown): CommerceAddress["location_source"] {
  return value === "gps" || value === "map" || value === "search" || value === "manual" ? value : null;
}

function maybeJson(value: unknown): unknown {
  if (typeof value !== "string") return value;
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (!trimmed.startsWith("{") && !trimmed.startsWith("[")) return value;
  try {
    return JSON.parse(trimmed);
  } catch {
    return value;
  }
}

function normaliseAddress(raw: unknown, fallbackId: number): CommerceAddress | null {
  if (!raw || typeof raw !== "object") return null;
  const record = raw as Record<string, unknown>;
  const addressLine1 = text(record.address_line1);
  const city = text(record.city);
  const recipient = text(record.recipient_name);
  if (!addressLine1 || !city || !recipient) return null;

  const rawId = Number(record.id);
  return {
    id: Number.isSafeInteger(rawId) && rawId > 0 ? rawId : fallbackId,
    recipient_name: recipient,
    phone: text(record.phone),
    country: text(record.country) || "IR",
    province: nullableText(record.province),
    city,
    neighborhood: nullableText(record.neighborhood),
    address_line1: addressLine1,
    address_line2: nullableText(record.address_line2),
    building_number: nullableText(record.building_number),
    unit_number: nullableText(record.unit_number),
    postal_code: text(record.postal_code),
    instructions: nullableText(record.instructions),
    latitude: coordinate(record.latitude),
    longitude: coordinate(record.longitude),
    location_source: locationSource(record.location_source),
    is_default: record.is_default === true,
  };
}

/** Canonical signature used to prevent duplicate address entries. */
export function addressSignature(address: CommerceAddress): string {
  const parts = [
    address.recipient_name,
    address.phone,
    address.country,
    address.province ?? "",
    address.city,
    address.address_line1,
    address.address_line2 ?? "",
    address.building_number ?? "",
    address.unit_number ?? "",
    address.postal_code,
    address.latitude === null || address.latitude === undefined ? "" : String(address.latitude),
    address.longitude === null || address.longitude === undefined ? "" : String(address.longitude),
  ];
  return parts.map((part) => part.trim().toLowerCase()).join("|");
}

function ensureSingleDefault(addresses: CommerceAddress[]): CommerceAddress[] {
  if (addresses.length === 0) return addresses;
  const defaultIndex = addresses.findIndex((address) => address.is_default);
  const chosen = defaultIndex >= 0 ? defaultIndex : 0;
  return addresses.map((address, index) => ({ ...address, is_default: index === chosen }));
}

function normaliseList(input: unknown[]): CommerceAddress[] {
  const seenIds = new Set<number>();
  let nextId = 1;
  const result: CommerceAddress[] = [];
  const seenSignatures = new Set<string>();

  for (const entry of input) {
    const address = normaliseAddress(entry, nextId);
    if (!address) continue;
    while (seenIds.has(address.id)) address.id = nextId;
    seenIds.add(address.id);
    nextId = Math.max(nextId, address.id + 1);

    const signature = addressSignature(address);
    if (seenSignatures.has(signature)) continue;
    seenSignatures.add(signature);
    result.push(address);
  }
  return ensureSingleDefault(result);
}

/**
 * Read the address book from stored meta. Accepts the current envelope, a bare
 * array, or the legacy single-address blob (`onyx_address`).
 */
export function readAddressStore(raw: unknown, legacy?: unknown): CommerceAddress[] {
  const parsed = maybeJson(raw);
  let rows: unknown[] = [];

  if (Array.isArray(parsed)) {
    rows = parsed;
  } else if (parsed && typeof parsed === "object") {
    const record = parsed as Record<string, unknown>;
    if (Array.isArray(record.addresses)) rows = record.addresses;
    else rows = [record];
  }

  const addresses = normaliseList(rows);
  if (addresses.length > 0) return addresses;

  const legacyParsed = maybeJson(legacy);
  if (legacyParsed && typeof legacyParsed === "object") {
    return normaliseList([legacyParsed]);
  }
  return [];
}

export function writeAddressStore(addresses: CommerceAddress[]): AddressStoreEnvelope {
  return { version: ADDRESS_STORE_VERSION, addresses: ensureSingleDefault(addresses) };
}

export type UpsertAddressResult =
  | { ok: true; addresses: CommerceAddress[]; address: CommerceAddress; created: boolean; duplicate: boolean }
  | { ok: false; reason: "not_found" };

/**
 * Create or update one address. Repeating the same form submission returns the
 * existing entry instead of creating a duplicate. Missing `addressId` means
 * "create", and an unknown `addressId` is rejected (ownership is checked by the
 * caller before this function).
 */
export function upsertAddress(
  addresses: CommerceAddress[],
  input: ShippingAddress,
  addressId?: number | null,
): UpsertAddressResult {
  const candidate = normaliseAddress(
    {
      ...input,
      id: addressId && addressId > 0 ? addressId : 0,
      is_default: addresses.length === 0,
    },
    addresses.length + 1,
  );
  if (!candidate) {
    // Input already passed server validation; this is defensive only.
    return { ok: false, reason: "not_found" };
  }

  const signature = addressSignature(candidate);
  const duplicateIndex = addresses.findIndex((address) => addressSignature(address) === signature);
  if (duplicateIndex >= 0) {
    const duplicate = addresses[duplicateIndex];
    const targetIndex = addressId && addressId > 0
      ? addresses.findIndex((address) => address.id === addressId)
      : -1;
    // Editing an address into another existing one removes the edited duplicate
    // instead of silently keeping both.
    const output = targetIndex >= 0 && targetIndex !== duplicateIndex
      ? addresses.filter((_, index) => index !== targetIndex)
      : addresses.map((address, index) =>
          index === duplicateIndex ? { ...address, is_default: address.is_default || duplicate.is_default } : address,
        );
    return {
      ok: true,
      addresses: ensureSingleDefault(output),
      address: ensureSingleDefault(output).find((address) => address.id === duplicate.id) ?? duplicate,
      created: false,
      duplicate: true,
    };
  }

  if (addressId && addressId > 0) {
    const index = addresses.findIndex((address) => address.id === addressId);
    if (index < 0) return { ok: false, reason: "not_found" };
    const updated: CommerceAddress = {
      ...candidate,
      id: addressId,
      is_default: addresses[index].is_default,
    };
    const output = addresses.map((address, current) => (current === index ? updated : address));
    return { ok: true, addresses: ensureSingleDefault(output), address: updated, created: false, duplicate: false };
  }

  const nextId = addresses.reduce((max, address) => Math.max(max, address.id), 0) + 1;
  const created: CommerceAddress = { ...candidate, id: nextId, is_default: addresses.length === 0 };
  const output = ensureSingleDefault([...addresses, created]);
  return { ok: true, addresses: output, address: output.find((address) => address.id === nextId) ?? created, created: true, duplicate: false };
}

export function deleteAddress(addresses: CommerceAddress[], addressId: number): CommerceAddress[] {
  const filtered = addresses.filter((address) => address.id !== addressId);
  return ensureSingleDefault(filtered);
}

export function setDefaultAddress(addresses: CommerceAddress[], addressId: number): CommerceAddress[] {
  if (!addresses.some((address) => address.id === addressId)) return addresses;
  return addresses.map((address) => ({ ...address, is_default: address.id === addressId }));
}

/** Convert a stored address into the validated checkout address shape. */
export function toShippingAddress(address: CommerceAddress): ShippingAddress {
  return {
    recipient_name: address.recipient_name,
    phone: address.phone,
    country: address.country || "IR",
    province: address.province,
    city: address.city,
    neighborhood: address.neighborhood ?? null,
    address_line1: address.address_line1,
    address_line2: address.address_line2,
    building_number: address.building_number ?? null,
    unit_number: address.unit_number ?? null,
    postal_code: address.postal_code || null,
    instructions: address.instructions ?? null,
    latitude: address.latitude ?? null,
    longitude: address.longitude ?? null,
    location_source: address.location_source ?? null,
  };
}
