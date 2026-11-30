import fs from "fs";
import path from "path";
import { resolveDataFile } from "@/lib/serverDataDir";

export type StorageBackendMode = "UPSTASH_REDIS" | "LOCAL_DISK" | "EPHEMERAL_TMP";

export interface StorageHealthInfo {
  mode: StorageBackendMode;
  persistentAcrossDevices: boolean;
  providerLabel: string;
  isVercel: boolean;
  warning?: string;
}

const KEY_PREFIX = "rotorcraft:v1:";

function getRedisCredentials(): { url: string; token: string } | null {
  const url = (
    process.env.UPSTASH_REDIS_REST_URL ||
    process.env.KV_REST_API_URL ||
    ""
  ).trim();
  const token = (
    process.env.UPSTASH_REDIS_REST_TOKEN ||
    process.env.KV_REST_API_TOKEN ||
    ""
  ).trim();

  if (url && token) {
    return { url: url.replace(/\/+$/, ""), token };
  }
  return null;
}

export function getStorageHealth(): StorageHealthInfo {
  const isVercel = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
  const redis = getRedisCredentials();

  if (redis) {
    return {
      mode: "UPSTASH_REDIS",
      persistentAcrossDevices: true,
      providerLabel: "Upstash Redis Cloud Store (Shared Across All Devices)",
      isVercel,
    };
  }

  if (!isVercel) {
    return {
      mode: "LOCAL_DISK",
      persistentAcrossDevices: true,
      providerLabel: "Local Server Disk Store (.data/)",
      isVercel: false,
    };
  }

  return {
    mode: "EPHEMERAL_TMP",
    persistentAcrossDevices: false,
    providerLabel: "Temporary Serverless Container Storage (/tmp)",
    isVercel: true,
    warning:
      "Connect a free Upstash Redis database in Vercel (Project → Storage → Create Database → Upstash Redis) and redeploy so users, questions, telemetry, and live support chats persist permanently across all devices.",
  };
}

async function redisCommand(command: (string | number)[]): Promise<any> {
  const creds = getRedisCredentials();
  if (!creds) return null;

  const res = await fetch(creds.url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${creds.token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(command),
    cache: "no-store",
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`Upstash Redis REST error (${res.status}): ${errText}`);
  }

  const json = await res.json();
  return json?.result ?? null;
}

function readLocalSeedOrFile<T>(relativeFilePath: string, fallback: T): T {
  try {
    const file = resolveDataFile(relativeFilePath);
    if (fs.existsSync(file)) {
      return JSON.parse(fs.readFileSync(file, "utf-8")) as T;
    }
    const bundled = path.join(process.cwd(), ".data", relativeFilePath);
    if (fs.existsSync(bundled)) {
      return JSON.parse(fs.readFileSync(bundled, "utf-8")) as T;
    }
  } catch (err) {
    console.error(`universalStore local read error (${relativeFilePath}):`, err);
  }
  return fallback;
}

function writeLocalFile<T>(relativeFilePath: string, value: T): void {
  try {
    const file = resolveDataFile(relativeFilePath);
    fs.writeFileSync(file, JSON.stringify(value, null, 2), "utf-8");
  } catch (err) {
    console.error(`universalStore local write error (${relativeFilePath}):`, err);
  }
}

/**
 * Universal server-side read:
 * 1. If Upstash Redis is configured (UPSTASH_REDIS_REST_URL + TOKEN or KV_REST_API_URL + TOKEN),
 *    reads from shared cloud storage across all Vercel regions/devices (auto-seeding from bundled .data on first read).
 * 2. Otherwise reads from local server disk (.data/) or serverless /tmp fallback.
 */
export async function readUniversalStore<T>(
  storeKey: string,
  relativeFilePath: string,
  fallback: T
): Promise<T> {
  const creds = getRedisCredentials();
  if (creds) {
    try {
      const raw = await redisCommand(["GET", `${KEY_PREFIX}${storeKey}`]);
      if (typeof raw === "string" && raw.length > 0) {
        return JSON.parse(raw) as T;
      }
      // First read: seed Redis from local/bundled file or fallback so initial data exists universally
      const seed = readLocalSeedOrFile<T>(relativeFilePath, fallback);
      await redisCommand(["SET", `${KEY_PREFIX}${storeKey}`, JSON.stringify(seed)]);
      return seed;
    } catch (err) {
      console.error(`universalStore Redis GET fallback (${storeKey}):`, err);
    }
  }

  const localVal = readLocalSeedOrFile<T>(relativeFilePath, fallback);
  // Ensure file exists locally on first access
  try {
    const file = resolveDataFile(relativeFilePath);
    if (!fs.existsSync(file)) {
      fs.writeFileSync(file, JSON.stringify(localVal, null, 2), "utf-8");
    }
  } catch {}
  return localVal;
}

/**
 * Universal server-side write:
 * Persists to shared cloud Redis when configured AND mirrors to writable local server disk.
 */
export async function writeUniversalStore<T>(
  storeKey: string,
  relativeFilePath: string,
  value: T
): Promise<void> {
  const creds = getRedisCredentials();
  if (creds) {
    try {
      await redisCommand(["SET", `${KEY_PREFIX}${storeKey}`, JSON.stringify(value)]);
    } catch (err) {
      console.error(`universalStore Redis SET error (${storeKey}):`, err);
    }
  }
  writeLocalFile(relativeFilePath, value);
}
