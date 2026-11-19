import type {
  SupportConversation,
  SupportConversationSummary,
} from "@/types/support";

/** Browser-side client for the public support-chat API. */

export class SupportApiError extends Error {
  readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = "SupportApiError";
    this.status = status;
  }
}

async function read<T>(response: Response): Promise<T> {
  const payload = (await response.json().catch(() => null)) as (T & { message?: string }) | null;
  if (!response.ok) {
    const message =
      payload && typeof payload === "object" && "message" in payload
        ? String((payload as { message?: string }).message ?? "درخواست ناموفق بود.")
        : "درخواست ناموفق بود.";
    throw new SupportApiError(response.status, message);
  }
  return (payload ?? ({} as T)) as T;
}

export async function listConversations(): Promise<SupportConversationSummary[]> {
  const response = await fetch("/api/support/conversations", { cache: "no-store" });
  const data = await read<{ conversations?: SupportConversationSummary[] }>(response);
  return data.conversations ?? [];
}

export async function createConversation(input: {
  department: string;
  name: string;
  phone?: string;
  body: string;
}): Promise<SupportConversation> {
  const response = await fetch("/api/support/conversations", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  return read<SupportConversation>(response);
}

export async function fetchConversation(id: string): Promise<SupportConversation> {
  const response = await fetch(`/api/support/conversations/${encodeURIComponent(id)}`, {
    cache: "no-store",
  });
  return read<SupportConversation>(response);
}

export async function sendMessage(id: string, body: string): Promise<SupportConversation> {
  const response = await fetch(
    `/api/support/conversations/${encodeURIComponent(id)}/messages`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ body }),
    },
  );
  return read<SupportConversation>(response);
}

export async function closeConversation(id: string): Promise<SupportConversation> {
  const response = await fetch(
    `/api/support/conversations/${encodeURIComponent(id)}/close`,
    { method: "POST" },
  );
  return read<SupportConversation>(response);
}