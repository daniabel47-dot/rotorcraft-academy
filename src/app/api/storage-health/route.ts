import { NextResponse } from "next/server";
import { inspectLiveStorageHealth } from "@/lib/universalStore";

export const dynamic = "force-dynamic";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
  Pragma: "no-cache",
  Expires: "0",
};

export async function GET() {
  const health = await inspectLiveStorageHealth();
  return NextResponse.json(health, { headers: NO_STORE_HEADERS });
}
