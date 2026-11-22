import type {
  LocationSource,
  ShippingAddress,
  ShippingArea,
  ShippingMethodInput,
  ShippingValidationErrors,
} from "./types";
import { parseRegions, SUPPORTED_METHOD_IDS } from "./settings";

const PERSIAN_DIGITS = "۰۱۲۳۴۵۶۷۸۹";
const ARABIC_DIGITS = "٠١٢٣٤٥٦٧٨٩";

/** Convert Persian/Arabic digits to ASCII digits for storage and validation. */
export function normalizeDigits(value: string): string {
  return value.replace(/[۰-۹٠-٩]/g, (digit) => {
    const persian = PERSIAN_DIGITS.indexOf(digit);
    if (persian >= 0) return String(persian);
    return String(ARABIC_DIGITS.indexOf(digit));
  });
}

export function normalizePhone(input: string): string {
  let phone = normalizeDigits(input).replace(/[\s\-()]/g, "");
  if (phone.startsWith("+98")) phone = `0${phone.slice(3)}`;
  else if (phone.startsWith("0098")) phone = `0${phone.slice(4)}`;
  else if (/^9\d{9}$/.test(phone)) phone = `0${phone}`;
  return phone;
}

export function normalizePostalCode(input: string): string {
  return normalizeDigits(input).replace(/\s/g, "");
}

function asString(value: unknown): string {
  return typeof value === "string" ? value.trim() : value === null || value === undefined ? "" : String(value).trim();
}

function asOptionalString(value: unknown): string | null {
  const text = asString(value);
  return text || null;
}

function asCoordinate(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const parsed = Number(normalizeDigits(String(value)).replace(",", "."));
  return Number.isFinite(parsed) ? parsed : null;
}

const LOCATION_SOURCES: LocationSource[] = ["gps", "map", "search", "manual"];

export type AddressValidationResult =
  | { ok: true; value: ShippingAddress }
  | { ok: false; errors: ShippingValidationErrors };

export type AreaValidationResult =
  | { ok: true; value: ShippingArea }
  | { ok: false; errors: ShippingValidationErrors };

/**
 * Validate just the delivery area used for shipping quotes. Unlike the full
 * checkout address, a quote does not require a recipient/phone/street yet.
 */
export function validateShippingArea(input: unknown): AreaValidationResult {
  const record = input && typeof input === "object" ? (input as Record<string, unknown>) : {};
  const province = asString(record.province);
  const city = asString(record.city);
  const postal = normalizePostalCode(asString(record.postal_code));
  const lat = asCoordinate(record.latitude);
  const lng = asCoordinate(record.longitude);

  const errors: ShippingValidationErrors = {};
  if (!city) errors.city = "لطفاً شهر را وارد کنید.";
  if (postal && !/^\d{10}$/.test(postal)) errors.postal_code = "کد پستی واردشده معتبر نیست؛ باید ۱۰ رقم باشد.";
  if ((lat === null) !== (lng === null)) {
    errors.latitude = "برای ذخیرهٔ موقعیت روی نقشه، عرض و طول جغرافیایی هر دو لازم است.";
  } else if (lat !== null && lng !== null && (lat < -90 || lat > 90 || lng < -180 || lng > 180)) {
    errors.latitude = "موقعیت مکانی انتخاب‌شده معتبر نیست.";
  }

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return {
    ok: true,
    value: {
      province: province || null,
      city,
      postal_code: postal || null,
      latitude: lat,
      longitude: lng,
    },
  };
}

export function validateShippingAddress(input: unknown): AddressValidationResult {
  const record = input && typeof input === "object" ? (input as Record<string, unknown>) : {};
  const recipient = asString(record.recipient_name);
  const phone = normalizePhone(asString(record.phone));
  const province = asString(record.province);
  const city = asString(record.city);
  const addressLine1 = asString(record.address_line1);
  const postal = normalizePostalCode(asString(record.postal_code));
  const building = asString(record.building_number);
  const unit = asString(record.unit_number);
  const lat = asCoordinate(record.latitude);
  const lng = asCoordinate(record.longitude);
  const rawSource = asString(record.location_source).toLowerCase();
  const source = (LOCATION_SOURCES.includes(rawSource as LocationSource) ? rawSource : null) as LocationSource | null;

  const errors: ShippingValidationErrors = {};
  if (!recipient) errors.recipient_name = "لطفاً نام گیرنده را وارد کنید.";
  if (!phone) errors.phone = "لطفاً شماره موبایل را وارد کنید.";
  else if (!/^09\d{9}$/.test(phone)) errors.phone = "شماره موبایل واردشده معتبر نیست.";
  if (!province) errors.province = "لطفاً استان را وارد کنید.";
  if (!city) errors.city = "لطفاً شهر را وارد کنید.";
  if (!addressLine1) errors.address_line1 = "لطفاً آدرس تحویل سفارش را وارد کنید.";
  else if (addressLine1.length < 10) errors.address_line1 = "آدرس دقیق‌تری وارد کنید (حداقل ۱۰ نویسه).";
  if (postal && !/^\d{10}$/.test(postal)) errors.postal_code = "کد پستی واردشده معتبر نیست؛ باید ۱۰ رقم باشد.";
  if (rawSource && !source) errors.location_source = "منبع موقعیت مکانی معتبر نیست.";
  if ((lat === null) !== (lng === null)) {
    errors.latitude = "برای ذخیرهٔ موقعیت روی نقشه، عرض و طول جغرافیایی هر دو لازم است.";
  } else if (lat !== null && lng !== null) {
    if (lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      errors.latitude = "موقعیت مکانی انتخاب‌شده معتبر نیست.";
    }
  }

  if (Object.keys(errors).length > 0) return { ok: false, errors };

  const value: ShippingAddress = {
    recipient_name: recipient,
    phone,
    country: asOptionalString(record.country) ?? "IR",
    province,
    city,
    neighborhood: asOptionalString(record.neighborhood),
    address_line1: addressLine1,
    address_line2: asOptionalString(record.address_line2),
    building_number: building || null,
    unit_number: unit || null,
    postal_code: postal || null,
    instructions: asOptionalString(record.instructions),
    latitude: lat,
    longitude: lng,
    location_source: source ?? (lat !== null ? "manual" : null),
  };
  return { ok: true, value };
}

export type MethodValidationResult =
  | { ok: true; value: ShippingMethodInput }
  | { ok: false; errors: Record<string, string> };

export function validateShippingMethodInput(input: unknown): MethodValidationResult {
  const record = input && typeof input === "object" ? (input as Record<string, unknown>) : {};
  const name = asString(record.name_fa);
  const methodId = asString(record.method_id) || "flat_rate";
  const rawCost = record.cost === null || record.cost === undefined ? "" : String(record.cost).trim();
  const rawThreshold =
    record.free_shipping_threshold === null || record.free_shipping_threshold === undefined
      ? ""
      : String(record.free_shipping_threshold).trim();
  const rawSort = record.sort_order === null || record.sort_order === undefined ? "" : String(record.sort_order).trim();
  const errors: Record<string, string> = {};

  if (!name) errors.name_fa = "نام فارسی روش ارسال الزامی است.";
  if (!SUPPORTED_METHOD_IDS.includes(methodId as (typeof SUPPORTED_METHOD_IDS)[number])) {
    errors.method_id = "نوع روش ارسال پشتیبانی نمی‌شود.";
  }
  if (rawCost) {
    const cost = Number(rawCost);
    if (!Number.isFinite(cost) || cost < 0) errors.cost = "هزینهٔ ارسال باید عددی نامنفی باشد.";
  }
  if (rawThreshold) {
    const threshold = Number(rawThreshold);
    if (!Number.isFinite(threshold) || threshold < 0) {
      errors.free_shipping_threshold = "آستانهٔ ارسال رایگان باید عددی نامنفی باشد.";
    }
  }
  if (rawSort) {
    const sort = Number(rawSort);
    if (!Number.isFinite(sort) || sort < 0) errors.sort_order = "ترتیب نمایش باید عددی نامنفی باشد.";
  }
  const regions = parseRegions(
    Array.isArray(record.regions) ? (record.regions as string[]) : asString(record.regions),
  );
  if (regions.length > 30) errors.regions = "حداکثر ۳۰ شهر/کد پستی قابل تنظیم است.";
  if ((record.description ? asString(record.description) : "").length > 300) {
    errors.description = "توضیح روش ارسال نباید بیش از ۳۰۰ نویسه باشد.";
  }
  if ((record.estimated_days ? asString(record.estimated_days) : "").length > 60) {
    errors.estimated_days = "زمان تقریبی تحویل نباید بیش از ۶۰ نویسه باشد.";
  }

  if (Object.keys(errors).length > 0) return { ok: false, errors };

  const zoneId = Number(record.zone_id);
  const sortOrder = Number(rawSort);
  return {
    ok: true,
    value: {
      zone_id: Number.isFinite(zoneId) && zoneId >= 0 ? Math.floor(zoneId) : 0,
      method_id: methodId,
      name_fa: name,
      name_en: asOptionalString(record.name_en),
      description: asOptionalString(record.description),
      cost: rawCost,
      free_shipping_threshold: rawThreshold || null,
      estimated_days: asOptionalString(record.estimated_days),
      active: record.active !== false,
      default: record.default === true,
      sort_order: Number.isFinite(sortOrder) && sortOrder >= 0 ? Math.floor(sortOrder) : 0,
      regions,
    },
  };
}