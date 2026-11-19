import { NextResponse } from "next/server";
import { listPublicAnnouncements } from "@/lib/woocommerce/admin/features";

/** Public announcements for the storefront announcement bar. */
export async function GET() {
  try {
    const announcements = await listPublicAnnouncements();
    return NextResponse.json({ announcements });
  } catch {
    // Announcements are non-critical: never break the storefront.
    return NextResponse.json({ announcements: [] });
  }
}