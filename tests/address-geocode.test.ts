import { afterEach, describe, expect, it, vi } from "vitest";
import { geolocationErrorMessage, reverseGeocode, searchAddresses } from "@/lib/address/geocode";

const jsonResponse = (data: unknown, ok = true, status = 200) => ({
  ok,
  status,
  json: async () => data,
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("geolocation messages", () => {
  it("distinguishes denied, unavailable and timeout", () => {
    expect(geolocationErrorMessage(1)).toContain("دسترسی");
    expect(geolocationErrorMessage(2)).toContain("در دسترس نیست");
    expect(geolocationErrorMessage(3)).toContain("زمان");
  });
});

describe("Nominatim geocoding", () => {
  it("maps search results into readable suggestions", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse([
        {
          place_id: 1,
          lat: "35.6892",
          lon: "51.389",
          display_name: "تهران، ایران",
          address: {
            city: "تهران",
            state: "تهران",
            postcode: "1234567890",
            road: "خیابان ولیعصر",
            house_number: "10",
          },
        },
      ]),
    );
    vi.stubGlobal("fetch", fetchMock);

    const results = await searchAddresses("تهران");
    expect(results).toHaveLength(1);
    expect(results[0]).toMatchObject({
      latitude: 35.6892,
      longitude: 51.389,
      city: "تهران",
      province: "تهران",
      postal_code: "1234567890",
      address_line1: "خیابان ولیعصر 10",
    });
  });

  it("maps a reverse-geocoded address", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse({
        place_id: 2,
        lat: "35.7",
        lon: "51.4",
        display_name: "کرج، ایران",
        address: { city: "کرج", state: "البرز", postcode: "3100000000", road: "خیابان اصلی" },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const result = await reverseGeocode(35.7, 51.4);
    expect(result).toMatchObject({ city: "کرج", province: "البرز", address_line1: "خیابان اصلی" });
  });

  it("throws when the geocoder is unavailable", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse({}, false, 500)));
    await expect(searchAddresses("تهران")).rejects.toThrow();
  });
});