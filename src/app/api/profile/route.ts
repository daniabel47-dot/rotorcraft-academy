import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { DEFAULT_STUDENT_PROFILE } from "@/lib/profileManager";

const DATA_DIR = path.join(process.cwd(), ".data");
const PROFILE_FILE = path.join(DATA_DIR, "profile.json");

function ensureProfileFile() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(PROFILE_FILE)) {
    fs.writeFileSync(PROFILE_FILE, JSON.stringify(DEFAULT_STUDENT_PROFILE, null, 2), "utf-8");
  }
}

export async function GET() {
  try {
    ensureProfileFile();
    const data = fs.readFileSync(PROFILE_FILE, "utf-8");
    return NextResponse.json(JSON.parse(data));
  } catch (err) {
    console.error("GET /api/profile error:", err);
    return NextResponse.json(DEFAULT_STUDENT_PROFILE);
  }
}

export async function POST(request: Request) {
  try {
    ensureProfileFile();
    const body = await request.json();
    fs.writeFileSync(PROFILE_FILE, JSON.stringify(body, null, 2), "utf-8");
    return NextResponse.json({ success: true, profile: body });
  } catch (err) {
    console.error("POST /api/profile error:", err);
    return NextResponse.json({ error: "Failed to persist profile" }, { status: 500 });
  }
}
