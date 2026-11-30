import fs from "fs";
import path from "path";
import { createClient, type RedisClientType } from "redis";
import { resolveDataFile } from "@/lib/serverDataDir";

export type StorageBackendMode = "REDIS_CLOUD" | "UPSTASH_REDIS" | "LOCAL_DISK" | "EPHEMERAL_TMP";

export interface StorageHealthInfo {
  mode: StorageBackendMode;
  persistentAcrossDevices: boolean;
  providerLabel: string;
  isVercel: boolean;
  warning?: string;
}

const KEY_PREFIX = "rotorcraft:v1:";

// Reuse TCP Redis client across warm serverless invocations and Next.js HMR reloads
const globalForRedis = globalThis as typeof globalThis & {
  __rotorcraftRedisClient?: RedisClientType | null;
  __rotorcraftRedisUrl?: string;
  __rotorcraftRedisConnectPromise?: Promise<RedisClientType> | null;
};

function getTcpRedisUrl(): string | null {
  const direct = [process.env.REDIS_URL, process.env.KV_URL];
  for (const raw of direct) {
    const val = (raw || "").trim();
    if (val && (val.startsWith("redis://") || val.startsWith("rediss://"))) {
      return val;
    }
  }

  for (const key of Object.keys(process.env)) {
    if (key.endsWith("_REDIS_URL") || key.endsWith("_KV_URL")) {
      const val = (process.env[key] || "").trim();
      if (val && (val.startsWith("redis://") || val.startsWith("rediss://"))) {
        return val;
      }
    }
  }

  return null;
}

function getUpstashRestCredentials(): { url: string; token: string } | null {
  const directPairs: [string | undefined, string | undefined][] = [
    [process.env.UPSTASH_REDIS_REST_URL, process.env.UPSTASH_REDIS_REST_TOKEN],
    [process.env.KV_REST_API_URL, process.env.KV_REST_API_TOKEN],
  ];

  for (const [rawUrl, rawToken] of directPairs) {
    const url = (rawUrl || "").trim();
    const token = (rawToken || "").trim();
    if (url && token) {
      return { url: url.replace(/\/+$/, ""), token };
    }
  }

  // Also detect custom-prefixed Vercel Upstash / KV REST integrations (e.g. STORAGE_KV_REST_API_URL)
  for (const key of Object.keys(process.env)) {
    if (key.endsWith("_KV_REST_API_URL")) {
      const prefix = key.slice(0, -"_KV_REST_API_URL".length);
      const url = (process.env[key] || "").trim();
      const token = (process.env[`${prefix}_KV_REST_API_TOKEN`] || "").trim();
      if (url && token) {
        return { url: url.replace(/\/+$/, ""), token };
      }
    } else if (key.endsWith("_REDIS_REST_URL")) {
      const prefix = key.slice(0, -"_REDIS_REST_URL".length);
      const url = (process.env[key] || "").trim();
      const token = (process.env[`${prefix}_REDIS_REST_TOKEN`] || "").trim();
      if (url && token) {
        return { url: url.replace(/\/+$/, ""), token };
      }
    }
  }

  return null;
}

async function getConnectedRedisClient(): Promise<RedisClientType | null> {
  const url = getTcpRedisUrl();
  if (!url) return null;

  if (
    globalForRedis.__rotorcraftRedisClient &&
    globalForRedis.__rotorcraftRedisUrl === url &&
    globalForRedis.__rotorcraftRedisClient.isReady
  ) {
    return globalForRedis.__rotorcraftRedisClient;
  }

  if (
    globalForRedis.__rotorcraftRedisConnectPromise &&
    globalForRedis.__rotorcraftRedisUrl === url
  ) {
    return globalForRedis.__rotorcraftRedisConnectPromise;
  }

  // Close stale client if URL changed or socket closed
  if (globalForRedis.__rotorcraftRedisClient) {
    try {
      await globalForRedis.__rotorcraftRedisClient.disconnect();
    } catch {}
    globalForRedis.__rotorcraftRedisClient = null;
  }

  const client = createClient({
    url,
    socket: {
      connectTimeout: 5000,
      reconnectStrategy: (retries) => {
        if (retries > 2) return new Error("Redis connection retry limit reached");
        return Math.min(retries * 200, 1000);
      },
    },
  }) as RedisClientType;

  client.on("error", (err) => {
    console.error("Redis client error:", err?.message || err);
  });

  client.on("end", () => {
    if (globalForRedis.__rotorcraftRedisClient === client) {
      globalForRedis.__rotorcraftRedisClient = null;
    }
  });

  globalForRedis.__rotorcraftRedisUrl = url;
  const connectPromise = client
    .connect()
    .then(() => {
      globalForRedis.__rotorcraftRedisClient = client;
      return client;
    })
    .catch((err) => {
      if (globalForRedis.__rotorcraftRedisClient === client) {
        globalForRedis.__rotorcraftRedisClient = null;
      }
      try {
        client.disconnect().catch(() => {});
      } catch {}
      throw err;
    })
    .finally(() => {
      if (globalForRedis.__rotorcraftRedisConnectPromise === connectPromise) {
        globalForRedis.__rotorcraftRedisConnectPromise = null;
      }
    });

  globalForRedis.__rotorcraftRedisConnectPromise = connectPromise;
  return connectPromise;
}

export function getStorageHealth(): StorageHealthInfo {
  const isVercel = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
  const tcpRedis = getTcpRedisUrl();
  const restRedis = getUpstashRestCredentials();

  if (tcpRedis) {
    return {
      mode: "REDIS_CLOUD",
      persistentAcrossDevices: true,
      providerLabel: "Redis Cloud Store via REDIS_URL (Shared Across All Devices)",
      isVercel,
    };
  }

  if (restRedis) {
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
      "Connect a Redis database in Vercel (REDIS_URL or Upstash Redis) and redeploy so users, questions, telemetry, and live support chats persist permanently across all devices.",
  };
}

async function upstashRestCommand(command: (string | number)[]): Promise<any> {
  const creds = getUpstashRestCredentials();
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
 * 1. If REDIS_URL (or KV_URL / *_REDIS_URL) is configured, reads from shared Redis Cloud via official `redis` client.
 * 2. Else if Upstash REST (UPSTASH_REDIS_REST_URL + TOKEN or KV_REST_API_URL + TOKEN) is configured, reads via REST.
 * 3. Otherwise reads from local server disk (.data/) or serverless /tmp fallback.
 */
export async function readUniversalStore<T>(
  storeKey: string,
  relativeFilePath: string,
  fallback: T,
  options?: { throwOnRedisError?: boolean }
): Promise<T> {
  const fullKey = `${KEY_PREFIX}${storeKey}`;

  // 1. Primary: Official Redis TCP/TLS client (REDIS_URL)
  if (getTcpRedisUrl()) {
    try {
      const client = await getConnectedRedisClient();
      if (client) {
        const raw = await client.get(fullKey);
        if (typeof raw === "string" && raw.length > 0) {
          return JSON.parse(raw) as T;
        }
        // First read: seed Redis from local/bundled file or fallback so initial data exists universally
        const seed = readLocalSeedOrFile<T>(relativeFilePath, fallback);
        await client.set(fullKey, JSON.stringify(seed));
        return seed;
      }
    } catch (err) {
      console.error(`universalStore REDIS_URL GET fallback (${storeKey}):`, err);
      if (options?.throwOnRedisError) {
        throw err;
      }
    }
  }

  // 2. Secondary: Upstash Redis REST
  const creds = getUpstashRestCredentials();
  if (creds) {
    try {
      const raw = await upstashRestCommand(["GET", fullKey]);
      if (typeof raw === "string" && raw.length > 0) {
        return JSON.parse(raw) as T;
      }
      const seed = readLocalSeedOrFile<T>(relativeFilePath, fallback);
      await upstashRestCommand(["SET", fullKey, JSON.stringify(seed)]);
      return seed;
    } catch (err) {
      console.error(`universalStore Upstash REST GET fallback (${storeKey}):`, err);
      if (options?.throwOnRedisError) {
        throw err;
      }
    }
  }

  // 3. Local disk / serverless /tmp fallback
  const localVal = readLocalSeedOrFile<T>(relativeFilePath, fallback);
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
 * Persists to shared cloud Redis (REDIS_URL or Upstash REST) when configured AND mirrors to writable local server disk.
 */
export async function writeUniversalStore<T>(
  storeKey: string,
  relativeFilePath: string,
  value: T
): Promise<void> {
  const fullKey = `${KEY_PREFIX}${storeKey}`;
  const serialized = JSON.stringify(value);

  if (getTcpRedisUrl()) {
    try {
      const client = await getConnectedRedisClient();
      if (client) {
        await client.set(fullKey, serialized);
      }
    } catch (err) {
      console.error(`universalStore REDIS_URL SET error (${storeKey}):`, err);
    }
  } else {
    const creds = getUpstashRestCredentials();
    if (creds) {
      try {
        await upstashRestCommand(["SET", fullKey, serialized]);
      } catch (err) {
        console.error(`universalStore Upstash REST SET error (${storeKey}):`, err);
      }
    }
  }

  writeLocalFile(relativeFilePath, value);
}
