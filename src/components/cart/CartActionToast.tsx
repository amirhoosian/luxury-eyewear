"use client";

import { useEffect } from "react";
import { useCart } from "@/context/CartContext";
import { CheckCircle, WarningCircle, X } from "@phosphor-icons/react";

const AUTO_DISMISS_MS = 3600;

/**
 * بازخورد کوتاه عملیات سبد خرید. پیام موفقیت فقط پس از تأیید سرور
 * (برای کاربر واردشده) یا پس از اعمال قطعی سبد محلی تنظیم می‌شود.
 */
export default function CartActionToast() {
  const { feedback, dismissFeedback } = useCart();

  useEffect(() => {
    if (!feedback) return;
    const timer = window.setTimeout(dismissFeedback, AUTO_DISMISS_MS);
    return () => window.clearTimeout(timer);
  }, [feedback, dismissFeedback]);

  if (!feedback) return null;
  const isError = feedback.kind === "error";

  return (
    <div className={`cart-toast ${isError ? "is-error" : ""}`} role={isError ? "alert" : "status"}>
      {isError
        ? <WarningCircle size={16} weight="regular" aria-hidden="true" />
        : <CheckCircle size={16} weight="regular" aria-hidden="true" />}
      <span>{feedback.text}</span>
      <button type="button" aria-label="بستن پیام سبد خرید" onClick={dismissFeedback}>
        <X size={13} weight="regular" aria-hidden="true" />
      </button>
    </div>
  );
}
