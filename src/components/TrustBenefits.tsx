import { CreditCard, Headset, Truck } from "@phosphor-icons/react/ssr";

/**
 * Customer trust strip.
 *
 * Claims are intentionally limited to capabilities that exist in the store:
 * - shipping is configured for the Iran zone with post/pickup methods;
 * - customer support exists via the support chat/contact flow;
 * - payment is manual card-to-card (no online gateway).
 *
 * No free-shipping, delivery-time, warranty, authenticity guarantee, or
 * unconditional-return promise is made.
 */
const benefits = [
  {
    icon: Truck,
    title: "ارسال به سراسر کشور",
    detail: "ارسال با پست یا پیک",
  },
  {
    icon: Headset,
    title: "پشتیبانی مشتریان",
    detail: "پیش و پس از خرید",
  },
  {
    icon: CreditCard,
    title: "پرداخت کارت‌به‌کارت",
    detail: "انتقال بانکی و ارسال رسید",
  },
] as const;

export default function TrustBenefits() {
  return (
    <section className="trust-strip" aria-label="مزایای خرید از ONYX SHOP">
      <div className="trust-strip-inner shell">
        {benefits.map((benefit) => {
          const Icon = benefit.icon;
          return (
            <div className="trust-item" key={benefit.title}>
              <span className="trust-icon" aria-hidden="true">
                <Icon size={22} weight="regular" />
              </span>
              <span className="trust-copy">
                <strong>{benefit.title}</strong>
                <small>{benefit.detail}</small>
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
}