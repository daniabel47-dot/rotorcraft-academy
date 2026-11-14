import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { INITIAL_USERS } from "@/lib/userManager";

const DATA_DIR = path.join(process.cwd(), ".data");
const USERS_FILE = path.join(DATA_DIR, "users.json");

function ensureDataFile() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(USERS_FILE)) {
    fs.writeFileSync(USERS_FILE, JSON.stringify(INITIAL_USERS, null, 2), "utf-8");
  }
}

export async function GET() {
  try {
    ensureDataFile();
    const data = fs.readFileSync(USERS_FILE, "utf-8");
    return NextResponse.json(JSON.parse(data));
  } catch (err) {
    console.error("GET /api/users error:", err);
    return NextResponse.json(INITIAL_USERS);
  }
}

export async function POST(request: Request) {
  try {
    ensureDataFile();
    const body = await request.json();
    if (Array.isArray(body)) {
      fs.writeFileSync(USERS_FILE, JSON.stringify(body, null, 2), "utf-8");
      return NextResponse.json({ success: true, count: body.length });
    }
    return NextResponse.json({ error: "Invalid data format" }, { status: 400 });
  } catch (err) {
    console.error("POST /api/users error:", err);
    return NextResponse.json({ error: "Failed to persist users" }, { status: 500 });
  }
}
