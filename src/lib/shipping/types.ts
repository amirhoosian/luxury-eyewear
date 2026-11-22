/**
 * Shipping domain types shared by the admin panel, the storefront quote API
 * and the checkout UI. These are transport-agnostic: WooCommerce zones and
 * methods are mapped into these shapes at the edge.
 */

export type LocationSource = "gps" | "map" | "search" | "manual";

export type ShippingAddress = {
  recipient_name: string;
  phone: string;
  country?: string | null;
  province?: string | null;
  city?: string | null;
  neighborhood?: string | null;
  address_line1: string;
  address_line2?: string | null;
  building_number?: string | null;
  unit_number?: string | null;
  postal_code?: string | null;
  instructions?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  location_source?: LocationSource | null;
};

export type ShippingArea = Pick<
  ShippingAddress,
  "province" | "city" | "postal_code" | "latitude" | "longitude"
>;

export type ShippingMethodInput = {
  /** Zone to create the method in. Defaults to the fallback zone (0). */
  zone_id?: number;
  /** WooCommerce method type. Only registered core methods are accepted. */
  method_id?: string;
  name_fa: string;
  name_en?: string | null;
  description?: string | null;
  /** Empty string means "not configured yet" (quote will be confirmed manually). */
  cost: string | number;
  free_shipping_threshold?: string | number | null;
  estimated_days?: string | null;
  active?: boolean;
  /** Marks the method as the storefront's preselected option. */
  default?: boolean;
  sort_order?: number | null;
  /** Optional city names or postcode prefixes limiting availability. */
  regions?: string[] | string | null;
};

export type ShippingMethodSettings = {
  title: string;
  cost: string;
  description: string;
  estimated_days: string | null;
  free_shipping_threshold: string | null;
  active: boolean;
  is_default: boolean;
  sort_order: number;
  regions: string[];
};

export type ShippingMethod = {
  id: number;
  zone_id: number;
  zone_name: string;
  method_id: string;
  name_fa: string;
  name_en: string;
  description: string | null;
  cost: string;
  estimated_days: string | null;
  free_shipping_threshold: string | null;
  active: boolean;
  is_default: boolean;
  sort_order: number;
  regions: string[];
  /** Store API rate id when the method is available in a cart. */
  rate_id?: string | null;
  /** Authoritative quote in the store currency's major unit. */
  price?: string | null;
  available?: boolean;
  requires_confirmation?: boolean;
  unavailable_reason?: "disabled" | "out_of_area" | null;
};

export type ShippingZone = {
  id: number;
  name: string;
  order: number;
  locations: { code: string; type: string }[];
  methods: ShippingMethod[];
};

export type ShippingQuote = {
  methods: ShippingMethod[];
  default_method_id: number | null;
  currency: string;
  subtotal: string;
};

export type ShippingQuoteRequest = {
  address: ShippingAddress;
  subtotal: number | string;
};

export type ShippingValidationErrors = Partial<Record<keyof ShippingAddress, string>>;