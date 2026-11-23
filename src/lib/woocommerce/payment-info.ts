import { wcCredentials, wordpressInternalUrl } from "@/lib/woocommerce/env";
import { wcRequest } from "@/lib/woocommerce/client";

/**
 * Manual card-to-card payment information.
 *
 * AUTHORITATIVE SOURCE: the WooCommerce BACS gateway. Account details are not
 * exposed by `wc/v3/payment_gateways` (the `account_details` setting has no
 * value; WooCommerce stores them in the `woocommerce_bacs_accounts` option),
 * so a tiny read-only WordPress endpoint under the `wc-onyx/v1` namespace
 * (WooCommerce API-key protected) supplies them. Nothing is fabricated and no
 * online gateway is involved.
 */

export type PaymentAccount = {
  account_name: string | null;
  bank_name: string | null;
  account_number: string | null;
  sort_code: string | null;
  iban: string | null;
  bic: string | null;
};

export type PaymentInfo = {
  method: "bacs";
  enabled: boolean;
  title: string;
  description: string;
  instructions: string;
  accounts: PaymentAccount[];
  configured: boolean;
  missing_configuration: boolean;
  message: string | null;
};

export type WooGateway = {
  id?: string;
  title?: string;
  description?: string;
  enabled?: boolean;
  settings?: Record<string, { value?: unknown } | unknown>;
};

function asText(value: unknown): string {
  if (typeof value === "string") return value.trim();
  if (value === null || value === undefined) return "";
  return String(value).trim();
}

function nullableText(value: unknown): string | null {
  const text = asText(value);
  return text || null;
}

function settingValue(gateway: WooGateway | null, key: string): unknown {
  const setting = gateway?.settings?.[key];
  if (setting && typeof setting === "object" && "value" in setting) {
    return (setting as { value?: unknown }).value;
  }
  return setting;
}

export function normalisePaymentAccount(raw: unknown): PaymentAccount | null {
  if (!raw || typeof raw !== "object") return null;
  const record = raw as Record<string, unknown>;
  const account: PaymentAccount = {
    account_name: nullableText(record.account_name),
    bank_name: nullableText(record.bank_name),
    account_number: nullableText(record.account_number),
    sort_code: nullableText(record.sort_code),
    iban: nullableText(record.iban),
    bic: nullableText(record.bic),
  };
  const meaningful = Object.values(account).some(Boolean);
  return meaningful ? account : null;
}

export function normaliseAccounts(raw: unknown): PaymentAccount[] {
  let parsed: unknown = raw;
  if (typeof parsed === "string") {
    const trimmed = parsed.trim();
    if (!trimmed) return [];
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      return [];
    }
  }
  const rows: unknown[] = Array.isArray(parsed)
    ? parsed
    : parsed && typeof parsed === "object"
      ? [parsed]
      : [];
  return rows.map(normalisePaymentAccount).filter((account): account is PaymentAccount => Boolean(account));
}

function flattenGatewayAccount(gateway: WooGateway | null): PaymentAccount[] {
  if (!gateway) return [];
  const account: PaymentAccount = {
    account_name: nullableText(settingValue(gateway, "account_name")),
    bank_name: nullableText(settingValue(gateway, "bank_name")),
    account_number: nullableText(settingValue(gateway, "account_number")),
    sort_code: nullableText(settingValue(gateway, "sort_code")),
    iban: nullableText(settingValue(gateway, "iban")),
    bic: nullableText(settingValue(gateway, "bic")),
  };
  return Object.values(account).some(Boolean) ? [account] : [];
}

function instructionsContainAccount(text: string): boolean {
  // An Iranian card number (16 digits, optionally grouped) or an IBAN.
  return /\b(?:\d[ -]?){16}\b/.test(text) || /\bIR\d{24}\b/i.test(text);
}

export function buildPaymentInfo(
  gateway: WooGateway | null,
  accountsRaw: unknown,
): PaymentInfo {
  const enabledSetting = settingValue(gateway, "enabled");
  const enabled =
    enabledSetting === true ||
    enabledSetting === "yes" ||
    enabledSetting === 1 ||
    enabledSetting === "1" ||
    gateway?.enabled === true;

  const title = asText(settingValue(gateway, "title")) || asText(gateway?.title) || "انتقال بانکی (کارت به کارت)";
  const description = asText(settingValue(gateway, "description")) || asText(gateway?.description);
  const instructions = asText(settingValue(gateway, "instructions"));

  const accounts = normaliseAccounts(accountsRaw);
  if (accounts.length === 0) accounts.push(...flattenGatewayAccount(gateway));

  const hasPayableAccount = accounts.some((account) => Boolean(account.account_number || account.iban));
  const configured = hasPayableAccount || instructionsContainAccount(instructions);
  const missing = !configured;

  let message: string | null = null;
  if (!enabled) {
    message = "پرداخت کارت‌به‌کارت در فروشگاه فعال نیست. لطفاً با پشتیبانی تماس بگیرید.";
  } else if (missing) {
    message =
      "اطلاعات کارت فروشگاه هنوز در تنظیمات ووکامرس تکمیل نشده است. لطفاً تا تکمیل تنظیمات با پشتیبانی تماس بگیرید و مبلغی واریز نکنید.";
  }

  return {
    method: "bacs",
    enabled,
    title,
    description,
    instructions,
    accounts,
    configured,
    missing_configuration: missing,
    message,
  };
}

type CustomPaymentResponse = {
  gateway?: WooGateway;
  accounts?: unknown;
  settings?: WooGateway["settings"];
  title?: string;
  description?: string;
  instructions?: string;
  enabled?: boolean;
};

async function fetchCustomPaymentConfig(): Promise<CustomPaymentResponse | null> {
  let consumerKey: string;
  let consumerSecret: string;
  try {
    ({ consumerKey, consumerSecret } = wcCredentials());
  } catch {
    return null;
  }
  const url = new URL(`${wordpressInternalUrl()}/wp-json/wc-onyx/v1/payment-info`);
  url.searchParams.set("consumer_key", consumerKey);
  url.searchParams.set("consumer_secret", consumerSecret);
  const response = await fetch(url, {
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
    headers: { Accept: "application/json" },
  }).catch(() => null);
  if (!response?.ok) return null;
  return (await response.json().catch(() => null)) as CustomPaymentResponse | null;
}

export async function getWooPaymentInfo(): Promise<PaymentInfo> {
  const [gateway, custom] = await Promise.all([
    wcRequest<WooGateway>("/payment_gateways/bacs").catch(() => null),
    fetchCustomPaymentConfig(),
  ]);

  // The custom endpoint carries the authoritative accounts and, when Woo
  // changed shape, a full gateway snapshot.
  const mergedGateway: WooGateway | null = custom
    ? {
        ...(gateway ?? {}),
        ...(custom.gateway ?? {}),
        title: custom.title ?? custom.gateway?.title ?? gateway?.title,
        description: custom.description ?? custom.gateway?.description ?? gateway?.description,
        enabled: custom.enabled ?? custom.gateway?.enabled ?? gateway?.enabled,
        settings: {
          ...(gateway?.settings ?? {}),
          ...(custom.settings ?? {}),
          ...(custom.instructions !== undefined
            ? { instructions: { value: custom.instructions } }
            : {}),
        },
      }
    : gateway;

  return buildPaymentInfo(mergedGateway, custom?.accounts);
}
