"use client";

import dynamic from "next/dynamic";
import { useState, type FormEvent } from "react";
import { ArrowClockwise, MapPin, MagnifyingGlass, NavigationArrow } from "@phosphor-icons/react";
import type { LocationSource } from "@/lib/shipping/types";
import { geolocationErrorMessage, reverseGeocode, searchAddresses, type GeocodeResult } from "@/lib/address/geocode";

const AddressMap = dynamic(() => import("@/components/checkout/AddressMap"), {
  ssr: false,
  loading: () => <div className="address-map address-map--loading" aria-hidden="true" />,
});

export type AddressLocationValue = {
  latitude: number | null;
  longitude: number | null;
  location_source: LocationSource | null;
};

export type GeocodeFill = {
  city?: string;
  province?: string;
  postal_code?: string;
  address_line1?: string;
};

type AddressLocationPickerProps = {
  value: AddressLocationValue;
  onChange: (patch: Partial<AddressLocationValue>) => void;
  onGeocodeFill?: (fields: GeocodeFill) => void;
};

type Notice = { kind: "info" | "success" | "error"; text: string } | null;

const SOURCE_LABELS: Record<LocationSource, string> = {
  gps: "موقعیت دستگاه",
  map: "انتخاب روی نقشه",
  search: "جستجوی نشانی",
  manual: "ورود دستی",
};

function coordinate(value: number | null): string {
  return value === null || !Number.isFinite(value) ? "" : String(value);
}

export default function AddressLocationPicker({ value, onChange, onGeocodeFill }: AddressLocationPickerProps) {
  const [latInput, setLatInput] = useState(coordinate(value.latitude));
  const [lngInput, setLngInput] = useState(coordinate(value.longitude));
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<GeocodeResult[]>([]);
  const [pending, setPending] = useState<GeocodeResult | null>(null);
  const [notice, setNotice] = useState<Notice>(null);
  const [locating, setLocating] = useState(false);
  const [searching, setSearching] = useState(false);

  const applyCoordinates = (latitude: number, longitude: number, source: LocationSource) => {
    setLatInput(coordinate(latitude));
    setLngInput(coordinate(longitude));
    onChange({ latitude, longitude, location_source: source });
  };

  const useGps = () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setNotice({
        kind: "error",
        text: "موقعیت مکانی دستگاه در دسترس نیست؛ می‌توانید آدرس را دستی وارد کنید.",
      });
      return;
    }
    setLocating(true);
    setNotice(null);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocating(false);
        applyCoordinates(position.coords.latitude, position.coords.longitude, "gps");
        setNotice({
          kind: "success",
          text: "موقعیت فعلی روی نقشه تنظیم شد؛ در صورت نیاز نشانگر را کمی جابه‌جا کنید.",
        });
      },
      (error) => {
        setLocating(false);
        const text = geolocationErrorMessage(error.code);
        setNotice({ kind: "error", text });
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 },
    );
  };

  const search = async (event: FormEvent) => {
    event.preventDefault();
    const text = query.trim();
    if (text.length < 3) {
      setNotice({ kind: "error", text: "برای جستجوی نشانی حداقل ۳ نویسه وارد کنید." });
      return;
    }
    setSearching(true);
    setNotice(null);
    try {
      const items = await searchAddresses(text);
      setResults(items);
      setNotice(
        items.length > 0
          ? { kind: "info", text: "یکی از نتایج را انتخاب کنید؛ سپس نشانی روی نقشه نمایش داده می‌شود." }
          : { kind: "error", text: "نتیجه‌ای یافت نشد؛ می‌توانید آدرس را دستی وارد کنید." },
      );
    } catch {
      setResults([]);
      setNotice({
        kind: "error",
        text: "جستجوی نشانی ممکن نشد؛ اتصال اینترنت را بررسی کنید یا آدرس را دستی وارد کنید.",
      });
    } finally {
      setSearching(false);
    }
  };

  const selectResult = (result: GeocodeResult) => {
    applyCoordinates(result.latitude, result.longitude, "search");
    setResults([]);
    setPending(result);
    setNotice({
      kind: "success",
      text: "موقعیت روی نقشه تنظیم شد. برای پر کردن فیلدهای نشانی، «استفاده از این نشانی» را تأیید کنید.",
    });
  };

  const findAddress = async () => {
    if (value.latitude === null || value.longitude === null) {
      setNotice({ kind: "error", text: "ابتدا موقعیتی روی نقشه انتخاب کنید." });
      return;
    }
    setSearching(true);
    setNotice(null);
    try {
      const result = await reverseGeocode(value.latitude, value.longitude);
      setPending(result);
      setNotice(
        result
          ? { kind: "info", text: "نشانی پیشنهادی از روی موقعیت پیدا شد؛ در صورت تأیید، فیلدها پر می‌شوند." }
          : { kind: "error", text: "نشانی از روی موقعیت پیدا نشد؛ می‌توانید آدرس را دستی وارد کنید." },
      );
    } catch {
      setNotice({ kind: "error", text: "یافتن نشانی از روی موقعیت ممکن نشد؛ آدرس را دستی وارد کنید." });
    } finally {
      setSearching(false);
    }
  };

  const commitManual = () => {
    const lat = Number(latInput);
    const lng = Number(lngInput);
    if (!latInput.trim() || !lngInput.trim() || !Number.isFinite(lat) || !Number.isFinite(lng)) {
      setNotice({ kind: "error", text: "عرض و طول جغرافیایی باید هر دو عدد باشند." });
      return;
    }
    if (lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      setNotice({ kind: "error", text: "موقعیت مکانی انتخاب‌شده معتبر نیست." });
      return;
    }
    onChange({ latitude: lat, longitude: lng, location_source: value.location_source ?? "manual" });
    setNotice({ kind: "success", text: "مختصات روی نقشه تنظیم شد." });
  };

  return (
    <div className="address-location">
      <div className="address-location-head">
        <span className="eyebrow">موقعیت تحویل</span>
        <p>
          می‌توانید روی نقشه انتخاب کنید، موقعیت فعلی دستگاه را بگیرید یا نشانی را جستجو کنید.
          ورود دستی آدرس همیشه در دسترس است.
        </p>
      </div>

      <div className="address-location-actions">
        <button className="button button-outline" type="button" onClick={useGps} disabled={locating}>
          <NavigationArrow size={16} weight="regular" aria-hidden="true" />
          {locating ? "در حال یافتن موقعیت…" : "استفاده از موقعیت فعلی"}
        </button>
        {value.latitude !== null && value.longitude !== null && (
          <button className="button button-outline" type="button" onClick={() => void findAddress()} disabled={searching}>
            <MapPin size={16} weight="regular" aria-hidden="true" />
            {searching ? "در حال یافتن نشانی…" : "یافتن نشانی از روی موقعیت"}
          </button>
        )}
      </div>

      <AddressMap
        latitude={value.latitude}
        longitude={value.longitude}
        onPick={(latitude, longitude) => {
          applyCoordinates(latitude, longitude, "map");
          setNotice(null);
        }}
      />

      <form className="address-search" onSubmit={search}>
        <label className="sr-only" htmlFor="address-search-input">
          جستجوی نشانی
        </label>
        <input
          id="address-search-input"
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="نام شهر، محله، خیابان یا مکان را وارد کنید…"
          dir="rtl"
        />
        <button className="button button-outline" type="submit" disabled={searching}>
          <MagnifyingGlass size={16} weight="regular" aria-hidden="true" />
          {searching ? "در حال جستجو…" : "جستجو"}
        </button>
      </form>

      {results.length > 0 && (
        <ul className="address-results">
          {results.map((result) => (
            <li key={result.id}>
              <button type="button" onClick={() => selectResult(result)}>
                <span>{result.label}</span>
                <small>
                  {result.city ?? ""} {result.province ?? ""}
                </small>
              </button>
            </li>
          ))}
        </ul>
      )}

      {pending && (
        <div className="address-pending">
          <div>
            <strong>نشانی پیشنهادی</strong>
            <span>{pending.label}</span>
          </div>
          <div className="address-pending-actions">
            <button
              className="button button-outline"
              type="button"
              onClick={() => {
                onGeocodeFill?.({
                  city: pending.city,
                  province: pending.province,
                  postal_code: pending.postal_code,
                  address_line1: pending.address_line1,
                });
                setNotice({ kind: "success", text: "فیلدهای نشانی با نشانی پیشنهادی پر شدند." });
              }}
            >
              استفاده از این نشانی
            </button>
            <button className="admin-text-button" type="button" onClick={() => setPending(null)}>
              نادیده گرفتن
            </button>
          </div>
        </div>
      )}

      <div className="address-coordinates">
        <label className="field field-narrow">
          <span>عرض جغرافیایی</span>
          <input
            type="number"
            step="any"
            inputMode="decimal"
            value={latInput}
            onChange={(event) => setLatInput(event.target.value)}
            dir="ltr"
            placeholder="35.6892"
          />
        </label>
        <label className="field field-narrow">
          <span>طول جغرافیایی</span>
          <input
            type="number"
            step="any"
            inputMode="decimal"
            value={lngInput}
            onChange={(event) => setLngInput(event.target.value)}
            dir="ltr"
            placeholder="51.3890"
          />
        </label>
        <button className="button button-outline" type="button" onClick={commitManual}>
          <ArrowClockwise size={15} weight="regular" aria-hidden="true" />
          اعمال مختصات
        </button>
      </div>

      <div className="address-location-meta">
        {value.latitude !== null && value.longitude !== null ? (
          <span>
            {SOURCE_LABELS[value.location_source ?? "manual"]} — {(value.latitude ?? 0).toFixed(5)}،{" "}
            {(value.longitude ?? 0).toFixed(5)}
          </span>
        ) : (
          <span>موقعیتی انتخاب نشده است.</span>
        )}
        {value.latitude !== null && value.longitude !== null ? (
          <a
            href={`https://www.openstreetmap.org/?mlat=${value.latitude}&mlon=${value.longitude}#map=16/${value.latitude}/${value.longitude}`}
            target="_blank"
            rel="noreferrer"
          >
            مشاهده در نقشه
          </a>
        ) : null}
      </div>

      {notice && (
        <p className={`form-message${notice.kind === "error" ? " form-error" : ""}`} role={notice.kind === "error" ? "alert" : "status"}>
          {notice.text}
        </p>
      )}
    </div>
  );
}