import "server-only";

import { NextResponse } from "next/server";
import { createRequestId, errorCode, errorFields, errorStatus, toUserMessage } from "./messages";

/**
 * Convert an error into a consistent JSON response with a correlation id.
 * Technical detail is logged server-side only; the response contains a mapped
 * Persian message, a stable code and (for validation) field errors.
 */
export function errorResponse(error: unknown, fallback?: string, statusOverride?: number) {
  const requestId = createRequestId();
  const status = statusOverride ?? errorStatus(error);
  const message = toUserMessage(error, fallback);
  const code = errorCode(error);
  const fields = errorFields(error);

  console.error("[onyx:error]", {
    requestId,
    status,
    code,
    message: error instanceof Error ? error.message : String(error),
  });

  return NextResponse.json(
    {
      message,
      code,
      requestId,
      ...(fields && Object.keys(fields).length > 0 ? { fields } : {}),
    },
    { status },
  );
}