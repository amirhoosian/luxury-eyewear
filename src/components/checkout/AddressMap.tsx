"use client";

import "leaflet/dist/leaflet.css";

import { useEffect, useRef, useState } from "react";
import type { LeafletMouseEvent, Map as LeafletMap, Marker } from "leaflet";

type AddressMapProps = {
  latitude: number | null;
  longitude: number | null;
  onPick: (latitude: number, longitude: number) => void;
};

const TEHRAN: [number, number] = [35.6892, 51.389];

export default function AddressMap({ latitude, longitude, onPick }: AddressMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const markerRef = useRef<Marker | null>(null);
  const onPickRef = useRef(onPick);
  const lastPickedRef = useRef("");
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    onPickRef.current = onPick;
  }, [onPick]);

  useEffect(() => {
    let cancelled = false;
    let map: LeafletMap | null = null;

    const init = async () => {
      try {
        const imported = await import("leaflet");
        const L = (imported as unknown as { default?: typeof import("leaflet") }).default ?? imported;
        if (cancelled || !containerRef.current) return;

        const start: [number, number] =
          latitude !== null && longitude !== null ? [latitude, longitude] : TEHRAN;

        map = L.map(containerRef.current, {
          center: start,
          zoom: latitude !== null ? 14 : 10,
          scrollWheelZoom: false,
          zoomControl: true,
        });
        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
          maxZoom: 19,
          attribution: "&copy; OpenStreetMap contributors",
        }).addTo(map);

        const marker = L.marker(start, { draggable: true }).addTo(map);
        const emit = (lat: number, lng: number) => {
          lastPickedRef.current = `${lat},${lng}`;
          onPickRef.current(lat, lng);
        };
        marker.on("dragend", () => {
          const point = marker.getLatLng();
          emit(point.lat, point.lng);
        });
        map.on("click", (event) => {
          const point = (event as LeafletMouseEvent).latlng;
          marker.setLatLng(point);
          emit(point.lat, point.lng);
        });

        mapRef.current = map;
        markerRef.current = marker;
        window.setTimeout(() => map?.invalidateSize(), 200);
      } catch {
        if (!cancelled) setFailed(true);
      }
    };

    void init();
    return () => {
      cancelled = true;
      map?.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
    // Initialise once; subsequent coordinate changes are handled below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const marker = markerRef.current;
    if (!map || !marker || latitude === null || longitude === null) return;
    marker.setLatLng([latitude, longitude]);
    const key = `${latitude},${longitude}`;
    if (lastPickedRef.current === key) return;
    const center = map.getCenter();
    if (Math.abs(center.lat - latitude) > 0.0005 || Math.abs(center.lng - longitude) > 0.0005) {
      map.setView([latitude, longitude], Math.max(map.getZoom(), 14));
    }
  }, [latitude, longitude]);

  return (
    <div className="address-map-wrap">
      <div
        ref={containerRef}
        className="address-map"
        role="application"
        aria-label="نقشه برای انتخاب موقعیت تحویل"
      />
      {failed && (
        <p className="form-message" role="status">
          نقشه بارگذاری نشد؛ می‌توانید مختصات را دستی وارد کنید یا آدرس را تایپ کنید.
        </p>
      )}
    </div>
  );
}