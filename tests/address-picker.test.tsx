import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi, type Mock } from "vitest";
import AddressLocationPicker from "@/components/checkout/AddressLocationPicker";
import { reverseGeocode, searchAddresses } from "@/lib/address/geocode";

vi.mock("next/dynamic", () => ({
  default: () => function AddressMapStub() {
    return <div data-testid="address-map-stub" />;
  },
}));

vi.mock("@/lib/address/geocode", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/address/geocode")>();
  return { ...actual, searchAddresses: vi.fn(), reverseGeocode: vi.fn() };
});

const searchMock = searchAddresses as unknown as Mock;
const reverseMock = reverseGeocode as unknown as Mock;

const geolocation = { getCurrentPosition: vi.fn() };

beforeEach(() => {
  Object.defineProperty(navigator, "geolocation", { value: geolocation, configurable: true });
  geolocation.getCurrentPosition.mockReset();
  searchMock.mockReset();
  reverseMock.mockReset();
});

afterEach(cleanup);

function renderPicker(onChange = vi.fn(), onGeocodeFill = vi.fn()) {
  render(
    <AddressLocationPicker
      value={{ latitude: null, longitude: null, location_source: null }}
      onChange={onChange}
      onGeocodeFill={onGeocodeFill}
    />,
  );
  return { onChange, onGeocodeFill };
}

describe("AddressLocationPicker", () => {
  it("explains a denied GPS permission and keeps manual entry available", async () => {
    geolocation.getCurrentPosition.mockImplementation((_success, error) => error({ code: 1 }));
    renderPicker();
    fireEvent.click(screen.getByRole("button", { name: /استفاده از موقعیت فعلی/ }));
    expect(await screen.findByText(/دسترسی به موقعیت مکانی داده نشد/)).toBeInTheDocument();
    expect(screen.getByLabelText("عرض جغرافیایی")).toBeInTheDocument();
  });

  it("explains an unavailable position", async () => {
    geolocation.getCurrentPosition.mockImplementation((_success, error) => error({ code: 2 }));
    renderPicker();
    fireEvent.click(screen.getByRole("button", { name: /استفاده از موقعیت فعلی/ }));
    expect(await screen.findByText(/موقعیت مکانی دستگاه در دسترس نیست/)).toBeInTheDocument();
  });

  it("explains a GPS timeout", async () => {
    geolocation.getCurrentPosition.mockImplementation((_success, error) => error({ code: 3 }));
    renderPicker();
    fireEvent.click(screen.getByRole("button", { name: /استفاده از موقعیت فعلی/ }));
    expect(await screen.findByText(/زمان زیادی برد/)).toBeInTheDocument();
  });

  it("applies a successful GPS position", async () => {
    const onChange = vi.fn();
    geolocation.getCurrentPosition.mockImplementation((success) =>
      success({ coords: { latitude: 35.6892, longitude: 51.389 } }),
    );
    renderPicker(onChange);
    fireEvent.click(screen.getByRole("button", { name: /استفاده از موقعیت فعلی/ }));
    expect(await screen.findByText(/موقعیت فعلی روی نقشه تنظیم شد/)).toBeInTheDocument();
    expect(onChange).toHaveBeenCalledWith({ latitude: 35.6892, longitude: 51.389, location_source: "gps" });
  });

  it("searches, selects a result and fills the address only on confirmation", async () => {
    searchMock.mockResolvedValue([
      {
        id: "1",
        label: "تهران، ایران",
        latitude: 35.7,
        longitude: 51.4,
        city: "تهران",
        province: "تهران",
        postal_code: "1234567890",
        address_line1: "خیابان ولیعصر",
      },
    ]);
    const onChange = vi.fn();
    const onGeocodeFill = vi.fn();
    renderPicker(onChange, onGeocodeFill);

    fireEvent.change(screen.getByPlaceholderText(/نام شهر، محله/), { target: { value: "تهران" } });
    fireEvent.click(screen.getByRole("button", { name: /جستجو/ }));

    const result = await screen.findByRole("button", { name: /تهران، ایران/ });
    fireEvent.click(result);
    expect(onChange).toHaveBeenCalledWith({ latitude: 35.7, longitude: 51.4, location_source: "search" });
    expect(onGeocodeFill).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "استفاده از این نشانی" }));
    expect(onGeocodeFill).toHaveBeenCalledWith(
      expect.objectContaining({ city: "تهران", province: "تهران", postal_code: "1234567890" }),
    );
  });

  it("accepts manually entered coordinates", () => {
    const onChange = vi.fn();
    renderPicker(onChange);
    fireEvent.change(screen.getByLabelText("عرض جغرافیایی"), { target: { value: "35.7" } });
    fireEvent.change(screen.getByLabelText("طول جغرافیایی"), { target: { value: "51.4" } });
    fireEvent.click(screen.getByRole("button", { name: /اعمال مختصات/ }));
    expect(onChange).toHaveBeenCalledWith({ latitude: 35.7, longitude: 51.4, location_source: "manual" });
  });
});