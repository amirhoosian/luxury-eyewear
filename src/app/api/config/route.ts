import { NextResponse } from "next/server";
import { connection } from "next/server";
import { backendName } from "@/lib/woocommerce/env";

export async function GET() {
  // Wait for the real request so BACKEND is read at run time, not build time.
  await connection();
  return NextResponse.json(
    { backend: backendName() },
    { headers: { "Cache-Control": "no-store" } },
  );
}