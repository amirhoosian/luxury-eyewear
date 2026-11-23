import { describe, expect, it } from "vitest";
import {
  allowedStageTransitions,
  canTransition,
  deriveOrderStage,
  isPaymentReceiptAllowed,
  nextFulfillmentForStage,
  nextWooStatusForStage,
  stageMessage,
} from "@/lib/orders/lifecycle";

describe("ONYX order lifecycle", () => {
  it("maps WooCommerce core statuses to the customer stage", () => {
    expect(deriveOrderStage({ wooStatus: "pending" })).toBe("awaiting_payment");
    expect(deriveOrderStage({ wooStatus: "on-hold" })).toBe("payment_review");
    expect(deriveOrderStage({ wooStatus: "processing" })).toBe("preparing");
    expect(deriveOrderStage({ wooStatus: "completed" })).toBe("delivered");
    expect(deriveOrderStage({ wooStatus: "cancelled" })).toBe("cancelled");
  });

  it("separates payment and fulfilment state", () => {
    expect(
      deriveOrderStage({ wooStatus: "processing", paymentStatus: "approved", fulfillmentStatus: "ready_to_ship" }),
    ).toBe("ready_to_ship");
    expect(
      deriveOrderStage({ wooStatus: "processing", paymentStatus: "approved", fulfillmentStatus: "shipped" }),
    ).toBe("shipped");
    expect(
      deriveOrderStage({ wooStatus: "processing", paymentStatus: "approved", fulfillmentStatus: "delivered" }),
    ).toBe("delivered");
    expect(
      deriveOrderStage({ wooStatus: "pending", paymentStatus: "rejected", fulfillmentStatus: "awaiting_payment" }),
    ).toBe("payment_rejected");
  });

  it("keeps an order unpaid after a receipt upload", () => {
    const stage = deriveOrderStage({
      wooStatus: "on-hold",
      paymentStatus: "receipt_submitted",
      fulfillmentStatus: "awaiting_payment",
    });
    expect(stage).toBe("payment_review");
    expect(isPaymentReceiptAllowed(stage)).toBe(false);
    expect(nextWooStatusForStage(stage)).toBeNull();
  });

  it("allows receipt submission only before review/approval", () => {
    expect(isPaymentReceiptAllowed("awaiting_payment")).toBe(true);
    expect(isPaymentReceiptAllowed("payment_rejected")).toBe(true);
    expect(isPaymentReceiptAllowed("payment_review")).toBe(false);
    expect(isPaymentReceiptAllowed("preparing")).toBe(false);
  });

  it("enforces valid transitions and rejects invalid ones", () => {
    expect(allowedStageTransitions("preparing")).toEqual(["ready_to_ship", "shipped", "cancelled"]);
    expect(canTransition("preparing", "shipped")).toBe(true);
    expect(canTransition("shipped", "delivered")).toBe(true);
    expect(canTransition("awaiting_payment", "shipped")).toBe(false);
    expect(canTransition("delivered", "preparing")).toBe(false);
    expect(canTransition("payment_review", "preparing")).toBe(false);
  });

  it("maps stages to WooCommerce-compatible statuses", () => {
    expect(nextWooStatusForStage("preparing")).toBe("processing");
    expect(nextWooStatusForStage("ready_to_ship")).toBe("processing");
    expect(nextWooStatusForStage("shipped")).toBe("processing");
    expect(nextWooStatusForStage("delivered")).toBe("completed");
    expect(nextWooStatusForStage("cancelled")).toBe("cancelled");
    expect(nextFulfillmentForStage("shipped")).toBe("shipped");
  });

  it("provides accurate Persian messages per stage", () => {
    expect(stageMessage("awaiting_payment")).toContain("در انتظار پرداخت");
    expect(stageMessage("payment_review")).toBe(
      "رسید پرداخت شما دریافت شد و سفارش در انتظار تأیید مدیریت است.",
    );
    expect(stageMessage("preparing")).toContain("پرداخت شما تأیید شد");
    expect(stageMessage("shipped", { carrier_name: "پست پیشتاز", tracking_number: "12345" })).toContain("12345");
    expect(stageMessage("delivered")).toBe("سفارش شما تحویل داده شد.");
  });
});