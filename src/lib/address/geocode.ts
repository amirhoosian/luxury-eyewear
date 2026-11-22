/**
 * OpenStreetMap Nominatim geocoding helpers.
 *
 * Nominatim is free (no API key) but has a strict usage policy: no autocomplete
 * on every keystroke, identify the app via the browser Referer, and cache
 * results. The UI therefore searches on explicit submit and debounces nothing.
 * For high-volume production use, point these functions at a paid provider.
 */

export type GeocodeResult = {
  id: string;
  label: string;
  latitude: number;
  longitude: number;
  city?: string;
  province?: string;
  postal_code?: string;
  address_line1?: string;
};

type NominatimAddress = {
  house_number?: string;
  road?: string;
  neighbourhood?: string;
  suburb?: string;
  city?: string;
  town?: string;
  village?: string;
  state?: string;
  postcode?: string;
  country?: string;
};

type NominatimItem = {
  place_id: number;
  lat: string;
  lon: string;
  display_name: string;
  address?: NominatimAddress;
};

const ENDPOINT = "https://nominatim.openstreetmap.org";

/** Map browser geolocation error codes to accurate Persian guidance. */
export function geolocationErrorMessage(code: number): string {
  if (code === 1) return "دسترسی به موقعیت مکانی داده نشد؛ می‌توانید آدرس را دستی وارد کنید.";
  if (code === 2) return "موقعیت مکانی دستگاه در دسترس نیست؛ می‌توانید آدرس را دستی وارد کنید.";
  return "یافتن موقعیت مکانی زمان زیادی برد؛ می‌توانید آدرس را دستی وارد کنید.";
}

function toResult(item: NominatimItem): GeocodeResult | null {
  const latitude = Number(item.lat);
  const longitude = Number(item.lon);
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
  const address = item.address ?? {};
  const street = [address.road, address.house_number].filter(Boolean).join(" ");
  return {
    id: String(item.place_id),
    label: item.display_name,
    latitude,
    longitude,
    city: address.city ?? address.town ?? address.village ?? address.neighbourhood,
    province: address.state,
    postal_code: address.postcode,
    address_line1: street || address.suburb || undefined,
  };
}

export async function searchAddresses(query: string): Promise<GeocodeResult[]> {
  const url = new URL(`${ENDPOINT}/search`);
  url.searchParams.set("q", query.trim());
  url.searchParams.set("format", "jsonv2");
  url.searchParams.set("addressdetails", "1");
  url.searchParams.set("limit", "5");
  url.searchParams.set("accept-language", "fa");

  const response = await fetch(url, {
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error("geocoding_unavailable");
  const data = (await response.json()) as NominatimItem[];
  if (!Array.isArray(data)) return [];
  return data.map(toResult).filter((item): item is GeocodeResult => item !== null);
}

export async function reverseGeocode(latitude: number, longitude: number): Promise<GeocodeResult | null> {
  const url = new URL(`${ENDPOINT}/reverse`);
  url.searchParams.set("lat", String(latitude));
  url.searchParams.set("lon", String(longitude));
  url.searchParams.set("format", "jsonv2");
  url.searchParams.set("addressdetails", "1");
  url.searchParams.set("accept-language", "fa");

  const response = await fetch(url, {
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error("geocoding_unavailable");
  const data = (await response.json()) as NominatimItem & { error?: string };
  if (data.error) return null;
  return toResult(data);
}