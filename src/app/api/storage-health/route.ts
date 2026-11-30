import { NextResponse } from "next/server";
import { getStorageHealth } from "@/lib/universalStore";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(getStorageHealth());
}
