"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useCart } from "@/context/CartContext";
import { useSession } from "@/context/SessionContext";
import { formatPrice, toPersianDigits } from "@/utils/format";
import { ArrowUpRight } from "@phosphor-icons/react";
import AddressLocationPicker, { type GeocodeFill } from "@/components/checkout/AddressLocationPicker";
import { toUserMessage } from "@/lib/errors/messages";
import { normalizePhone, normalizePostalCode } from "@/lib/shipping/validation";
import type { CommerceAddress } from "@/lib/directus/types";
import type { LocationSource, ShippingMethod } from "@/lib/shipping/types";

type AddressDraft = {
  recipient_name: string;
  phone: string;
  province: string;
  city: string;
  neighborhood: string;
  address_line1: string;
  building_number: string;
  unit_number: string;
  postal_code: string;
  instructions: string;
  latitude: number | null;
  longitude: number | null;
  location_source: LocationSource | null;
};

const emptyDraft: AddressDraft = {
  recipient_name: "",
  phone: "",
  province: "",
  city: "",
  neighborhood: "",
  address_line1: "",
  building_number: "",
  unit_number: "",
  postal_code: "",
  instructions: "",
  latitude: null,
  longitude: null,
  location_source: null,
};

const emptyDraftErrors: Partial<Record<keyof AddressDraft, string>> = {};

const SELECTED_ADDRESS_STORAGE_KEY = "onyx-checkout-address-id";
const SELECTED_SHIPPING_STORAGE_KEY = "onyx-checkout-shipping-id";

function validateDraft(draft: AddressDraft): Partial<Record<keyof AddressDraft, string>> {
  const errors: Partial<Record<keyof AddressDraft, string>> = {};
  const phone = normalizePhone(draft.phone);
  const postal = normalizePostalCode(draft.postal_code);
  if (!draft.recipient_name.trim()) errors.recipient_name = "لطفاً نام گیرنده را وارد کنید.";
  if (!phone) errors.phone = "لطفاً شماره موبایل را وارد کنید.";
  else if (!/^09\d{9}$/.test(phone)) errors.phone = "شماره موبایل واردشده معتبر نیست.";
  if (!draft.province.trim()) errors.province = "لطفاً استان را وارد کنید.";
  if (!draft.city.trim()) errors.city = "لطفاً شهر را وارد کنید.";
  if (!draft.address_line1.trim()) errors.address_line1 = "لطفاً آدرس تحویل سفارش را وارد کنید.";
  else if (draft.address_line1.trim().length < 10) errors.address_line1 = "آدرس دقیق‌تری وارد کنید (حداقل ۱۰ نویسه).";
  if (postal && !/^\d{10}$/.test(postal)) errors.postal_code = "کد پستی واردشده معتبر نیست؛ باید ۱۰ رقم باشد.";
  if ((draft.latitude === null) !== (draft.longitude === null)) {
    errors.latitude = "برای ذخیرهٔ موقعیت روی نقشه، عرض و طول جغرافیایی هر دو لازم است.";
  } else if (
    draft.latitude !== null &&
    draft.longitude !== null &&
    (draft.latitude < -90 || draft.latitude > 90 || draft.longitude < -180 || draft.longitude > 180)
  ) {
    errors.latitude = "موقعیت مکانی انتخاب‌شده معتبر نیست.";
  }
  return errors;
}

function legacyToShipping(rows: Record<string, unknown>[]): ShippingMethod[] {
  return rows.map((row, index) => ({
    id: Number(row.id),
    zone_id: 0,
    zone_name: "",
    method_id: String(row.code ?? "flat_rate"),
    name_fa: String(row.name_fa ?? row.name_en ?? "روش ارسال"),
    name_en: String(row.name_en ?? row.name_fa ?? ""),
    description: null,
    cost: String(row.cost ?? "0"),
    estimated_days: row.estimated_days ? String(row.estimated_days) : null,
    free_shipping_threshold: null,
    active: true,
    is_default: index === 0,
    sort_order: index,
    regions: [],
    available: true,
    price: String(row.cost ?? "0"),
  }));
}

export default function CheckoutContent() {
  const { status, user } = useSession();
  const { cart, serverCartActive, subtotal, clearCart } = useCart();
  const router = useRouter();
  const [backend, setBackend] = useState<"directus" | "woocommerce" | null>(null);
  const [addresses, setAddresses] = useState<CommerceAddress[] | null>(null);
  const [selectedAddressId, setSelectedAddressId] = useState<number | null>(null);
  const [editingAddressId, setEditingAddressId] = useState<number | null>(null);
  const [isSavingAddress, setIsSavingAddress] = useState(false);
  const [shippingMethods, setShippingMethods] = useState<ShippingMethod[]>([]);
  const [shippingMethodId, setShippingMethodId] = useState<number | null>(null);
  const [shippingQuoteLoaded, setShippingQuoteLoaded] = useState(false);
  const [shippingLoading, setShippingLoading] = useState(false);
  const [shippingError, setShippingError] = useState<string | null>(null);
  const [discountCode, setDiscountCode] = useState("");
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [draft, setDraft] = useState<AddressDraft>(emptyDraft);
  const [draftErrors, setDraftErrors] = useState<Partial<Record<keyof AddressDraft, string>>>(emptyDraftErrors);
  const [message, setMessage] = useState<{ kind: "error" | "success"; text: string } | null>(null);
  const [placedOrder, setPlacedOrder] = useState<{
    orderId: string;
    orderNumber: string;
    total: string;
    status: string;
    paymentUrl: string;
  } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Resolve the active backend at request time (the layout is statically
  // prerendered, so a build-time prop would be baked incorrectly).
  useEffect(() => {
    let cancelled = false;
    fetch("/api/config", { cache: "no-store" })
      .then((response) => response.json())
      .then((data: { backend?: string }) => {
        if (!cancelled) setBackend(data.backend === "woocommerce" ? "woocommerce" : "directus");
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  // Load saved addresses. Shipping is quoted separately once an address is known.
  useEffect(() => {
    if (status !== "authenticated") return;
    let cancelled = false;
    (async () => {
      const response = await fetch("/api/commerce/addresses", { cache: "no-store" }).catch(() => null);
      const payload = await response?.json().catch(() => null);
      if (cancelled) return;
      if (response?.ok) {
        const list: CommerceAddress[] = Array.isArray(payload?.data) ? payload.data : [];
        setAddresses(list);
        let storedId: number | null = null;
        try {
          const raw = window.localStorage.getItem(SELECTED_ADDRESS_STORAGE_KEY);
          const parsed = raw ? Number(raw) : null;
          if (parsed !== null && Number.isSafeInteger(parsed)) storedId = parsed;
        } catch {
          storedId = null;
        }
        const preferred =
          list.find((address) => address.id === storedId) ??
          list.find((address) => address.is_default) ??
          list[0] ??
          null;
        setSelectedAddressId(preferred?.id ?? null);
        if (preferred) {
          try {
            window.localStorage.setItem(SELECTED_ADDRESS_STORAGE_KEY, String(preferred.id));
          } catch {
            // Storage can be unavailable (private mode); selection still works.
          }
        }
        if (list.length === 0) setShowAddressForm(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [status]);

  // Authoritative shipping quote from the server (WooCommerce zones/settings).
  useEffect(() => {
    if (status !== "authenticated") return;
    let cancelled = false;

    (async () => {
      const selected = addresses?.find((address) => address.id === selectedAddressId) ?? null;
      const area = selected
        ? {
            province: selected.province,
            city: selected.city,
            postal_code: selected.postal_code,
            latitude: selected.latitude ?? null,
            longitude: selected.longitude ?? null,
          }
        : showAddressForm
          ? {
              province: draft.province,
              city: draft.city,
              postal_code: draft.postal_code,
              latitude: draft.latitude,
              longitude: draft.longitude,
            }
          : null;

      if (!area || !area.city || area.city.trim().length < 2) {
        if (cancelled) return;
        setShippingMethods([]);
        setShippingQuoteLoaded(false);
        setShippingError(null);
        setShippingMethodId(null);
        return;
      }

      setShippingLoading(true);
      try {
        const response = await fetch("/api/shipping/quote", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ address: area, subtotal }),
        });
        const payload = await response.json().catch(() => null);
        if (cancelled) return;

        if (response.ok && Array.isArray(payload?.methods)) {
          const list = payload.methods as ShippingMethod[];
          setShippingMethods(list);
          let storedMethodId: number | null = null;
          try {
            const raw = window.localStorage.getItem(SELECTED_SHIPPING_STORAGE_KEY);
            const parsed = raw ? Number(raw) : null;
            if (parsed !== null && Number.isSafeInteger(parsed)) storedMethodId = parsed;
          } catch {
            storedMethodId = null;
          }
          const preferred =
            list.find((method) => method.id === storedMethodId) ??
            list.find((method) => method.id === payload.default_method_id) ??
            list[0] ??
            null;
          setShippingMethodId(preferred?.id ?? null);
          if (preferred) {
            try {
              window.localStorage.setItem(SELECTED_SHIPPING_STORAGE_KEY, String(preferred.id));
            } catch {
              // Ignore storage failures.
            }
          }
          setShippingError(typeof payload.message === "string" ? payload.message : null);
        } else if (response.status === 503) {
          // Directus fallback: keep the existing commerce endpoint working.
          const legacyResponse = await fetch("/api/commerce/shipping-methods", { cache: "no-store" }).catch(() => null);
          const legacy = await legacyResponse?.json().catch(() => null);
          const list = legacyToShipping(Array.isArray(legacy?.data) ? legacy.data : []);
          setShippingMethods(list);
          setShippingMethodId(list.find((method) => method.is_default)?.id ?? list[0]?.id ?? null);
          setShippingError(list.length > 0 ? null : "برای آدرس انتخاب‌شده روش ارسال فعالی وجود ندارد.");
        } else {
          setShippingMethods([]);
          setShippingMethodId(null);
          setShippingError(toUserMessage(payload, "محاسبه هزینهٔ ارسال ممکن نشد؛ لطفاً دوباره تلاش کنید."));
        }
        setShippingQuoteLoaded(true);
      } catch (error) {
        if (!cancelled) {
          setShippingMethods([]);
          setShippingMethodId(null);
          setShippingError(toUserMessage(error, "محاسبه هزینهٔ ارسال ممکن نشد؛ اتصال اینترنت را بررسی کنید."));
          setShippingQuoteLoaded(true);
        }
      } finally {
        if (!cancelled) setShippingLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [
    status,
    addresses,
    selectedAddressId,
    showAddressForm,
    draft.province,
    draft.city,
    draft.postal_code,
    draft.latitude,
    draft.longitude,
    subtotal,
  ]);

  if (status === "loading") return <main className="checkout-page shell"><p className="form-message" role="status">در حال بررسی نشست…</p></main>;

  if (status === "guest") {
    return (
      <main className="checkout-page shell">
        <header className="page-heading">
          <span className="eyebrow">تسویه حساب</span>
          <h1>تکمیل سفارش</h1>
          <p>برای تکمیل خرید، وارد حساب کاربری شوید.</p>
        </header>
        <div className="empty-state">
          <strong>برای تکمیل خرید وارد حساب شوید.</strong>
          <p>سفارش‌ها به حساب کاربری متصل می‌شوند؛ سبد شما پس از ورود حفظ می‌شود.</p>
          <Link className="button button-light" href="/login">ورود به حساب</Link>
          <Link className="text-link" href="/register">ساخت حساب جدید</Link>
        </div>
      </main>
    );
  }

  if (placedOrder) {
    return (
      <main className="checkout-page shell">
        <div className="order-success">
          <span className="order-success-mark">O</span>
          <h1>سفارش شما ثبت شد.</h1>
          <p>شماره سفارش: <strong>{placedOrder.orderNumber}</strong></p>
          <p>مبلغ کل: {formatPrice(Number(placedOrder.total))} — وضعیت: در انتظار پرداخت</p>
          <p className="demo-note">پرداخت این سفارش از طریق انتقال بانکی و تأیید کارشناس فروشگاه انجام می‌شود؛ هیچ پرداخت آنلاینی در این مرحله انجام نشده است.</p>
          <div className="checkout-success-actions">
            <Link className="button button-light" href={placedOrder.paymentUrl}>پرداخت و ارسال رسید</Link>
            <Link className="text-link" href="/account/orders">سفارش‌های من</Link>
            <Link className="text-link" href="/products">ادامه خرید</Link>
          </div>
        </div>
      </main>
    );
  }

  if (cart.length === 0) {
    return (
      <main className="checkout-page shell">
        <header className="page-heading">
          <span className="eyebrow">تسویه حساب</span>
          <h1>تکمیل سفارش</h1>
          <p>آدرس و روش ارسال را انتخاب کنید.</p>
        </header>
        <div className="empty-state">
          <strong>سبد خرید شما خالی است.</strong>
          <p>برای تسویه حساب، ابتدا فریمی به سبد اضافه کنید.</p>
          <Link className="button button-light" href="/products">مشاهده فروشگاه</Link>
        </div>
      </main>
    );
  }

  const selectedAddress = addresses?.find((address) => address.id === selectedAddressId) ?? null;
  const selectedShipping = shippingMethods.find((method) => method.id === shippingMethodId) ?? null;
  const shippingRequiresConfirmation = Boolean(
    selectedShipping && (selectedShipping.requires_confirmation || selectedShipping.price === null),
  );
  const shippingCost = selectedShipping ? Number(selectedShipping.price ?? selectedShipping.cost) || 0 : 0;
  const shippingLabel = !selectedShipping
    ? "—"
    : shippingRequiresConfirmation
      ? "پس از هماهنگی"
      : formatPrice(shippingCost);
  const payableTotal = subtotal + (shippingRequiresConfirmation ? 0 : shippingCost);
  const cannotSubmit =
    isSubmitting ||
    shippingLoading ||
    !shippingQuoteLoaded ||
    (shippingQuoteLoaded && shippingMethods.length === 0) ||
    !selectedAddress;

  const selectAddress = (addressId: number) => {
    setSelectedAddressId(addressId);
    try {
      window.localStorage.setItem(SELECTED_ADDRESS_STORAGE_KEY, String(addressId));
    } catch {
      // Storage can be unavailable; selection still applies for this visit.
    }
  };

  const selectShipping = (methodId: number) => {
    setShippingMethodId(methodId);
    try {
      window.localStorage.setItem(SELECTED_SHIPPING_STORAGE_KEY, String(methodId));
    } catch {
      // Ignore storage failures.
    }
  };

  const startCreateAddress = () => {
    setEditingAddressId(null);
    setDraft(emptyDraft);
    setDraftErrors(emptyDraftErrors);
    setShowAddressForm(true);
    setMessage(null);
  };

  const startEditAddress = (address: CommerceAddress) => {
    setEditingAddressId(address.id);
    setDraft({
      recipient_name: address.recipient_name,
      phone: address.phone,
      province: address.province ?? "",
      city: address.city,
      neighborhood: address.neighborhood ?? "",
      address_line1: address.address_line1,
      building_number: address.building_number ?? "",
      unit_number: address.unit_number ?? "",
      postal_code: address.postal_code,
      instructions: address.instructions ?? "",
      latitude: address.latitude ?? null,
      longitude: address.longitude ?? null,
      location_source: address.location_source ?? null,
    });
    setDraftErrors(emptyDraftErrors);
    setShowAddressForm(true);
    setMessage(null);
  };

  const cancelAddressEdit = () => {
    setShowAddressForm(false);
    setEditingAddressId(null);
    setDraft(emptyDraft);
    setDraftErrors(emptyDraftErrors);
    setMessage(null);
  };

  const removeAddress = async (address: CommerceAddress) => {
    if (!window.confirm(`آدرس «${address.recipient_name} — ${address.city}» حذف شود؟`)) return;
    try {
      const response = await fetch(`/api/commerce/addresses/${address.id}`, { method: "DELETE" }).catch(() => null);
      const payload = await response?.json().catch(() => null);
      if (!response?.ok) {
        setMessage({
          kind: "error",
          text: toUserMessage(payload, "حذف آدرس ممکن نشد؛ لطفاً دوباره تلاش کنید."),
        });
        return;
      }
      const list: CommerceAddress[] = Array.isArray(payload?.data) ? payload.data : [];
      setAddresses(list);
      if (list.length === 0) {
        setShowAddressForm(true);
        setEditingAddressId(null);
        setSelectedAddressId(null);
        try {
          window.localStorage.removeItem(SELECTED_ADDRESS_STORAGE_KEY);
        } catch {
          // Ignore storage failures.
        }
      }
      if (selectedAddressId === address.id && list.length > 0) {
        const next = list.find((entry) => entry.is_default) ?? list[0] ?? null;
        setSelectedAddressId(next?.id ?? null);
        if (next) selectAddress(next.id);
      }
      if (editingAddressId === address.id) cancelAddressEdit();
      setMessage({ kind: "success", text: "آدرس حذف شد." });
    } catch {
      setMessage({ kind: "error", text: "حذف آدرس ممکن نشد؛ اتصال اینترنت را بررسی کنید." });
    }
  };

  const saveAddress = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSavingAddress) return;
    const errors = validateDraft(draft);
    setDraftErrors(errors);
    if (Object.keys(errors).length > 0) return;
    const phone = normalizePhone(draft.phone);
    const postal = normalizePostalCode(draft.postal_code);

    // Defence-in-depth: validate on the server before persisting the address.
    const validation = await fetch("/api/address/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ address: { ...draft, phone, postal_code: postal } }),
    }).catch(() => null);
    if (validation && !validation.ok) {
      const validationPayload = await validation.json().catch(() => null);
      if (validationPayload?.fields) setDraftErrors(validationPayload.fields);
      setMessage({
        kind: "error",
        text: toUserMessage(validationPayload, "اطلاعات آدرس معتبر نیست؛ لطفاً فیلدها را بررسی کنید."),
      });
      return;
    }

    setIsSavingAddress(true);
    setMessage(null);
    const editing = editingAddressId !== null;
    const response = await fetch(
      editing ? `/api/commerce/addresses/${editingAddressId}` : "/api/commerce/addresses",
      {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...draft,
          phone,
          postal_code: postal,
          location_source: draft.location_source ?? (draft.latitude !== null ? "manual" : null),
          country: "ایران",
          is_default: (addresses?.length ?? 0) === 0,
        }),
      },
    ).catch(() => null);
    setIsSavingAddress(false);

    if (response?.ok) {
      const payload = await response.json().catch(() => null);
      const saved = payload?.data as CommerceAddress | undefined;
      if (Array.isArray(payload?.addresses)) {
        setAddresses(payload.addresses as CommerceAddress[]);
      } else {
        setAddresses((current) => {
          if (!saved) return current ?? [];
          const exists = (current ?? []).some((address) => address.id === saved.id);
          return exists
            ? (current ?? []).map((address) => (address.id === saved.id ? saved : address))
            : [saved, ...(current ?? [])];
        });
      }
      if (saved) selectAddress(saved.id);
      setShowAddressForm(false);
      setEditingAddressId(null);
      setDraft(emptyDraft);
      setDraftErrors(emptyDraftErrors);
      setMessage({
        kind: "success",
        text: editing ? "آدرس با موفقیت ویرایش شد." : "آدرس جدید ذخیره شد و برای این سفارش انتخاب شد.",
      });
      return;
    }
    const payload = await response?.json().catch(() => null);
    setMessage({
      kind: "error",
      text: toUserMessage(payload, "ذخیره آدرس ممکن نشد؛ لطفاً دوباره تلاش کنید."),
    });
  };

  const placeOrder = async () => {
    if (isSubmitting) return;
    if (!selectedAddress) {
      setMessage({ kind: "error", text: "لطفاً آدرس تحویل سفارش را انتخاب کنید." });
      return;
    }
    if (shippingQuoteLoaded && shippingMethods.length === 0) {
      setMessage({ kind: "error", text: "برای آدرس انتخاب‌شده روش ارسال فعالی وجود ندارد." });
      return;
    }
    if (!selectedShipping) {
      setMessage({ kind: "error", text: "روش ارسال را انتخاب کنید." });
      return;
    }
    setIsSubmitting(true);
    setMessage(null);
    const response = await fetch("/api/commerce/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Idempotency-Key": crypto.randomUUID() },
      body: JSON.stringify({
        address_id: selectedAddress.id,
        shipping_method_id: shippingMethodId,
        shipping_address: selectedAddress,
        shipping_quote: {
          method_id: selectedShipping.id,
          code: selectedShipping.method_id,
          price: selectedShipping.price,
          requires_confirmation: shippingRequiresConfirmation,
        },
        items: cart.map((item) => ({
          product_id: Number(item.product.id),
          variation_id: item.variantId ?? null,
          quantity: item.quantity,
        })),
        email: user?.email,
        discount_code: discountCode.trim() || undefined,
      }),
    }).catch(() => null);
    const payload = await response?.json().catch(() => null);
    if (response?.ok && payload?.data) {
      const orderId = String(payload.data.order_id ?? "");
      const paymentUrl =
        typeof payload.data.payment_url === "string" && payload.data.payment_url
          ? payload.data.payment_url
          : orderId
            ? `/account/orders/${orderId}/pay`
            : "/account/orders";
      setPlacedOrder({
        orderId,
        orderNumber: payload.data.order_number,
        total: payload.data.total,
        status: payload.data.status,
        paymentUrl,
      });
      // The order exists; empty the cart so a refresh cannot place it twice.
      // Woo returns an order id and owns the payment page; Directus keeps the
      // previous inline success screen.
      if (orderId) {
        await clearCart().catch(() => undefined);
        router.push(paymentUrl);
      } else {
        setIsSubmitting(false);
      }
      return;
    }
    setIsSubmitting(false);
    setMessage({
      kind: "error",
      text: toUserMessage(payload, "ثبت سفارش ممکن نشد؛ لطفاً دوباره تلاش کنید."),
    });
  };

  const updateDraft = (key: keyof AddressDraft) => (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setDraft((current) => ({ ...current, [key]: event.target.value }));

  const fillFromGeocode = (fields: GeocodeFill) => {
    setDraft((current) => ({
      ...current,
      ...(fields.city ? { city: fields.city } : {}),
      ...(fields.province ? { province: fields.province } : {}),
      ...(fields.postal_code ? { postal_code: fields.postal_code } : {}),
      ...(fields.address_line1 ? { address_line1: fields.address_line1 } : {}),
    }));
  };

  return (
    <main className="checkout-page shell">
      <header className="page-heading">
        <span className="eyebrow">تسویه حساب</span>
        <h1>تکمیل سفارش</h1>
        <p>آدرس و روش ارسال را انتخاب کنید. قیمت‌ها در سرور محاسبه و تأیید می‌شوند.</p>
      </header>

      <div className="checkout-layout">
        <div className="checkout-form">
          {backend === "directus" && !serverCartActive && (
            <p className="form-error" role="alert">سبد شما همگام‌سازی نشده است؛ صفحه را دوباره بارگذاری کنید.</p>
          )}

          <fieldset className="checkout-section">
            <legend>آدرس تحویل</legend>
            {addresses && addresses.length > 0 && (
              <div className="address-options">
                {addresses.map((address) => (
                  <div className={`shipping-option ${selectedAddressId === address.id ? "is-active" : ""}`} key={address.id}>
                    <label className="shipping-option-main">
                      <input type="radio" name="address" checked={selectedAddressId === address.id} onChange={() => selectAddress(address.id)} />
                      <span className="shipping-option-label">
                        <strong>{address.recipient_name}{address.is_default ? " (پیش‌فرض)" : ""}</strong>
                        <small>{address.city}، {address.address_line1} — {toPersianDigits(address.postal_code)}</small>
                        {address.latitude !== null && address.latitude !== undefined && address.longitude !== null && address.longitude !== undefined && (
                          <small dir="ltr">موقعیت: {address.latitude.toFixed(5)}، {address.longitude.toFixed(5)}</small>
                        )}
                      </span>
                    </label>
                    {backend === "woocommerce" && (
                      <span className="shipping-option-actions">
                        <button className="text-link" type="button" onClick={() => startEditAddress(address)}>ویرایش</button>
                        <button className="text-link danger" type="button" onClick={() => void removeAddress(address)}>حذف</button>
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
            {!showAddressForm ? (
              <button className="text-link" type="button" onClick={startCreateAddress}>افزودن آدرس جدید</button>
            ) : (
              <form className="address-form" onSubmit={saveAddress} noValidate>
                <div className="address-form-heading">
                  <strong>{editingAddressId !== null ? "ویرایش آدرس" : "افزودن آدرس جدید"}</strong>
                  <button className="text-link" type="button" onClick={cancelAddressEdit}>انصراف</button>
                </div>
                <div className="field-grid">
                  <label className="field">
                    <span>نام گیرنده</span>
                    <input value={draft.recipient_name} onChange={updateDraft("recipient_name")} aria-invalid={draftErrors.recipient_name ? true : undefined} autoComplete="name" />
                    {draftErrors.recipient_name && <span className="field-error">{draftErrors.recipient_name}</span>}
                  </label>
                  <label className="field">
                    <span>شماره موبایل</span>
                    <input value={draft.phone} onChange={updateDraft("phone")} inputMode="tel" dir="ltr" aria-invalid={draftErrors.phone ? true : undefined} autoComplete="tel" />
                    {draftErrors.phone && <span className="field-error">{draftErrors.phone}</span>}
                  </label>
                  <label className="field">
                    <span>استان</span>
                    <input value={draft.province} onChange={updateDraft("province")} aria-invalid={draftErrors.province ? true : undefined} autoComplete="address-level1" />
                    {draftErrors.province && <span className="field-error">{draftErrors.province}</span>}
                  </label>
                  <label className="field">
                    <span>شهر</span>
                    <input value={draft.city} onChange={updateDraft("city")} aria-invalid={draftErrors.city ? true : undefined} autoComplete="address-level2" />
                    {draftErrors.city && <span className="field-error">{draftErrors.city}</span>}
                  </label>
                </div>

                <div className="field-grid">
                  <label className="field">
                    <span>محله</span>
                    <input value={draft.neighborhood} onChange={updateDraft("neighborhood")} autoComplete="address-level3" />
                  </label>
                  <label className="field">
                    <span>شماره ساختمان</span>
                    <input value={draft.building_number} onChange={updateDraft("building_number")} inputMode="numeric" dir="ltr" />
                  </label>
                  <label className="field">
                    <span>واحد</span>
                    <input value={draft.unit_number} onChange={updateDraft("unit_number")} inputMode="numeric" dir="ltr" />
                  </label>
                </div>

                <label className="field">
                  <span>آدرس کامل</span>
                  <textarea value={draft.address_line1} onChange={updateDraft("address_line1")} rows={2} aria-invalid={draftErrors.address_line1 ? true : undefined} autoComplete="street-address" />
                  {draftErrors.address_line1 && <span className="field-error">{draftErrors.address_line1}</span>}
                </label>

                <div className="field-grid">
                  <label className="field field-narrow">
                    <span>کد پستی (اختیاری)</span>
                    <input value={draft.postal_code} onChange={updateDraft("postal_code")} inputMode="numeric" dir="ltr" aria-invalid={draftErrors.postal_code ? true : undefined} autoComplete="postal-code" />
                    {draftErrors.postal_code && <span className="field-error">{draftErrors.postal_code}</span>}
                  </label>
                  <label className="field">
                    <span>توضیحات تحویل</span>
                    <input value={draft.instructions} onChange={updateDraft("instructions")} placeholder="مثلاً زنگ واحد ۳ را بزنید" />
                  </label>
                </div>

                <AddressLocationPicker
                  value={{
                    latitude: draft.latitude,
                    longitude: draft.longitude,
                    location_source: draft.location_source,
                  }}
                  onChange={(patch) =>
                    setDraft((current) => ({
                      ...current,
                      ...(patch.latitude !== undefined ? { latitude: patch.latitude } : {}),
                      ...(patch.longitude !== undefined ? { longitude: patch.longitude } : {}),
                      ...(patch.location_source !== undefined ? { location_source: patch.location_source } : {}),
                    }))
                  }
                  onGeocodeFill={fillFromGeocode}
                />

                {Object.values(draftErrors).filter(Boolean).length > 0 && (
                  <p className="form-error" role="alert">{Object.values(draftErrors).find(Boolean)}</p>
                )}
                <button className="button button-outline" type="submit" disabled={isSavingAddress}>
                  {isSavingAddress ? "در حال ذخیره…" : editingAddressId !== null ? "ذخیره تغییرات" : "ذخیره آدرس"}
                </button>
              </form>
            )}
          </fieldset>

          <fieldset className="checkout-section">
            <legend>روش ارسال</legend>
            {shippingLoading ? (
              <p className="muted-note" role="status">در حال محاسبهٔ هزینهٔ ارسال…</p>
            ) : shippingError ? (
              <p className="form-error" role="alert">{shippingError}</p>
            ) : shippingMethods.length === 0 ? (
              <p className="muted-note">
                {shippingQuoteLoaded
                  ? "برای آدرس انتخاب‌شده روش ارسال فعالی وجود ندارد."
                  : "برای مشاهدهٔ روش‌های ارسال، آدرس تحویل را کامل کنید."}
              </p>
            ) : (
              <div className="shipping-options">
                {shippingMethods.map((method) => (
                  <label className={`shipping-option ${shippingMethodId === method.id ? "is-active" : ""}`} key={`${method.zone_id}-${method.id}`}>
                    <input type="radio" name="shipping" checked={shippingMethodId === method.id} onChange={() => selectShipping(method.id)} />
                    <span className="shipping-option-label">
                      <strong>
                        {method.name_fa}
                        {method.is_default && <em className="shipping-default-inline">پیش‌فرض</em>}
                      </strong>
                      {method.description && <small>{method.description}</small>}
                      {method.estimated_days && <small>حدود {method.estimated_days}</small>}
                    </span>
                    <span className="shipping-option-price">
                      {method.requires_confirmation || method.price === null
                        ? "پس از هماهنگی"
                        : formatPrice(Number(method.price ?? method.cost))}
                    </span>
                  </label>
                ))}
              </div>
            )}
            {shippingRequiresConfirmation && (
              <p className="demo-note">هزینهٔ ارسال این روش پس از هماهنگی با شما نهایی می‌شود.</p>
            )}
          </fieldset>

          <fieldset className="checkout-section">
            <legend>کد تخفیف</legend>
            <div className="checkout-discount">
              <input value={discountCode} onChange={(event) => setDiscountCode(event.target.value)} placeholder="کد تخفیف (اختیاری)" aria-label="کد تخفیف" dir="ltr" />
              <small>اعتبار کد در سرور هنگام ثبت سفارش بررسی می‌شود.</small>
            </div>
          </fieldset>

          <fieldset className="checkout-section">
            <legend>پرداخت</legend>
            <p className="payment-placeholder">پرداخت این سفارش به‌صورت انتقال بانکی (کارت به کارت) پس از ثبت سفارش انجام می‌شود و توسط کارشناس فروشگاه تأیید می‌گردد. درگاه پرداخت آنلاین در این نسخه فعال نیست.</p>
          </fieldset>

          {message && <p className={message.kind === "error" ? "form-error" : "form-message"} role={message.kind === "error" ? "alert" : "status"}>{message.text}</p>}
        </div>

        <aside className="order-summary" aria-label="خلاصه سفارش">
          <h2>خلاصه سفارش</h2>
          <ul className="checkout-items">
            {cart.map((item) => (
              <li key={`${item.product.id}-${item.variantId ?? "base"}`}>
                <span>{item.product.name}{item.selectedColor ? ` — ${item.selectedColor.name}` : ""} × {toPersianDigits(item.quantity)}</span>
                <strong>{formatPrice(item.product.price * item.quantity)}</strong>
              </li>
            ))}
          </ul>
          <div className="summary-row"><span>جمع اقلام</span><strong>{formatPrice(subtotal)}</strong></div>
          <div className="summary-row"><span>ارسال</span><strong>{shippingLabel}</strong></div>
          <div className="summary-row total-row"><span>مبلغ قابل پرداخت</span><strong>{formatPrice(payableTotal)}</strong></div>
          {shippingRequiresConfirmation && (
            <p className="demo-note">هزینهٔ ارسال پس از هماهنگی به مبلغ نهایی افزوده می‌شود.</p>
          )}
          <p className="demo-note">مبلغ نهایی پس از بررسی و تأیید سرور محاسبه می‌شود.</p>
          <button className="button button-light full-button" type="button" onClick={() => void placeOrder()} disabled={cannotSubmit}>
            {isSubmitting ? "در حال ثبت…" : <>ثبت سفارش <ArrowUpRight size={17} weight="regular" aria-hidden="true" /></>}
          </button>
        </aside>
      </div>
    </main>
  );
}