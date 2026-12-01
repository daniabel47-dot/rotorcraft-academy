import fs from "fs";
import path from "path";
import { Pool } from "pg";
import { createClient, type RedisClientType } from "redis";
import { resolveDataFile } from "@/lib/serverDataDir";

export type StorageBackendMode =
  | "POSTGRES"
  | "REDIS_CLOUD"
  | "UPSTASH_REDIS"
  | "LOCAL_DISK"
  | "EPHEMERAL_TMP";

export type StorageDurabilityLevel =
  | "ACID_DATABASE"
  | "PERSISTENT_KEY_VALUE"
  | "LOCAL_DISK"
  | "EPHEMERAL";

export interface StorageHealthInfo {
  mode: StorageBackendMode;
  durabilityLevel: StorageDurabilityLevel;
  persistentAcrossDevices: boolean;
  providerLabel: string;
  isVercel: boolean;
  connected?: boolean;
  redisEvictionPolicy?: string | null;
  storedUsersCount?: number;
  recommendation?: string;
  warning?: string;
}

export const KEY_PREFIX = "rotorcraft:v1:";

// Reuse DB pools / Redis clients across warm serverless invocations and Next.js HMR reloads
const globalForStore = globalThis as typeof globalThis & {
  __rotorcraftPgPool?: Pool | null;
  __rotorcraftPgUrl?: string;
  __rotorcraftPgSchemaReady?: Promise<void> | null;
  __rotorcraftRedisClient?: RedisClientType | null;
  __rotorcraftRedisUrl?: string;
  __rotorcraftRedisConnectPromise?: Promise<RedisClientType> | null;
};

function isPostgresConnectionString(val: string): boolean {
  return val.startsWith("postgres://") || val.startsWith("postgresql://");
}

export function getPostgresUrl(): string | null {
  const direct = [
    process.env.POSTGRES_URL,
    process.env.DATABASE_URL,
    process.env.NEON_DATABASE_URL,
    process.env.SUPABASE_DB_URL,
    process.env.POSTGRES_PRISMA_URL,
    process.env.POSTGRES_URL_NON_POOLING,
  ];
  for (const raw of direct) {
    const val = (raw || "").trim();
    if (val && isPostgresConnectionString(val)) {
      return val;
    }
  }

  for (const key of Object.keys(process.env)) {
    if (key.endsWith("_POSTGRES_URL") || key.endsWith("_DATABASE_URL")) {
      const val = (process.env[key] || "").trim();
      if (val && isPostgresConnectionString(val)) {
        return val;
      }
    }
  }

  return null;
}

export function getTcpRedisUrl(): string | null {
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

export function getUpstashRestCredentials(): { url: string; token: string } | null {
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

function normalizePostgresConnectionString(rawUrl: string): {
  connectionString: string;
  isLocal: boolean;
  isNeon: boolean;
} {
  const isLocal =
    rawUrl.includes("localhost") ||
    rawUrl.includes("127.0.0.1") ||
    rawUrl.includes("sslmode=disable");
  const isNeon = rawUrl.includes(".neon.tech");

  try {
    const parsed = new URL(rawUrl);
    if (isNeon && parsed.searchParams.get("sslmode") === "require") {
      // Avoid pg-connection-string v2 deprecation warning while keeping full TLS + channel_binding
      parsed.searchParams.set("sslmode", "verify-full");
    }
    return { connectionString: parsed.toString(), isLocal, isNeon };
  } catch {
    return { connectionString: rawUrl, isLocal, isNeon };
  }
}

export async function getPostgresPool(): Promise<Pool | null> {
  const url = getPostgresUrl();
  if (!url) return null;

  if (globalForStore.__rotorcraftPgPool && globalForStore.__rotorcraftPgUrl === url) {
    return globalForStore.__rotorcraftPgPool;
  }

  if (globalForStore.__rotorcraftPgPool) {
    try {
      await globalForStore.__rotorcraftPgPool.end();
    } catch {}
    globalForStore.__rotorcraftPgPool = null;
    globalForStore.__rotorcraftPgSchemaReady = null;
  }

  const { connectionString, isLocal, isNeon } = normalizePostgresConnectionString(url);

  const pool = new Pool({
    connectionString,
    max: 5,
    idleTimeoutMillis: 15000,
    // 15s allows Neon Serverless auto-suspended compute to wake cleanly from cold start
    connectionTimeoutMillis: 15000,
    allowExitOnIdle: true,
    // Let Neon use verified TLS from sslmode=verify-full; keep compatible fallback for self-signed DBs
    ...(isLocal || isNeon ? {} : { ssl: { rejectUnauthorized: false } }),
  });

  pool.on("error", (err) => {
    console.error("PostgreSQL pool error:", err?.message || err);
  });

  globalForStore.__rotorcraftPgUrl = url;
  globalForStore.__rotorcraftPgPool = pool;
  globalForStore.__rotorcraftPgSchemaReady = null;
  return pool;
}

async function runIdempotentDdl(pool: Pool, sql: string): Promise<void> {
  try {
    await pool.query(sql);
  } catch (err: any) {
    // Ignore benign concurrent CREATE TABLE / CREATE INDEX races across cold serverless containers
    if (err?.code === "23505" || err?.code === "42P07") {
      return;
    }
    throw err;
  }
}

export async function ensurePostgresSchema(pool: Pool): Promise<void> {
  if (globalForStore.__rotorcraftPgSchemaReady) {
    return globalForStore.__rotorcraftPgSchemaReady;
  }

  const schemaPromise = (async () => {
    await runIdempotentDdl(
      pool,
      `
      CREATE TABLE IF NOT EXISTS rotorcraft_kv (
        store_key TEXT PRIMARY KEY,
        value JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
      `
    );

    await runIdempotentDdl(
      pool,
      `
      CREATE TABLE IF NOT EXISTS rotorcraft_users (
        id TEXT PRIMARY KEY,
        email TEXT NOT NULL,
        role TEXT NOT NULL,
        data JSONB NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
      `
    );

    await runIdempotentDdl(
      pool,
      `
      CREATE UNIQUE INDEX IF NOT EXISTS idx_rotorcraft_users_email_lower
      ON rotorcraft_users (LOWER(email));
      `
    );

    await runIdempotentDdl(
      pool,
      `
      CREATE TABLE IF NOT EXISTS rotorcraft_deleted_users (
        id TEXT PRIMARY KEY,
        email TEXT,
        deleted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        deleted_by TEXT
      );
      `
    );
  })().catch((err) => {
    globalForStore.__rotorcraftPgSchemaReady = null;
    throw err;
  });

  globalForStore.__rotorcraftPgSchemaReady = schemaPromise;
  return schemaPromise;
}

export async function getConnectedRedisClient(): Promise<RedisClientType | null> {
  const url = getTcpRedisUrl();
  if (!url) return null;

  if (
    globalForStore.__rotorcraftRedisClient &&
    globalForStore.__rotorcraftRedisUrl === url &&
    globalForStore.__rotorcraftRedisClient.isReady
  ) {
    return globalForStore.__rotorcraftRedisClient;
  }

  if (
    globalForStore.__rotorcraftRedisConnectPromise &&
    globalForStore.__rotorcraftRedisUrl === url
  ) {
    return globalForStore.__rotorcraftRedisConnectPromise;
  }

  // Close stale client if URL changed or socket closed
  if (globalForStore.__rotorcraftRedisClient) {
    try {
      await globalForStore.__rotorcraftRedisClient.disconnect();
    } catch {}
    globalForStore.__rotorcraftRedisClient = null;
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
    if (globalForStore.__rotorcraftRedisClient === client) {
      globalForStore.__rotorcraftRedisClient = null;
    }
  });

  globalForStore.__rotorcraftRedisUrl = url;
  const connectPromise = client
    .connect()
    .then(() => {
      globalForStore.__rotorcraftRedisClient = client;
      return client;
    })
    .catch((err) => {
      if (globalForStore.__rotorcraftRedisClient === client) {
        globalForStore.__rotorcraftRedisClient = null;
      }
      try {
        client.disconnect().catch(() => {});
      } catch {}
      throw err;
    })
    .finally(() => {
      if (globalForStore.__rotorcraftRedisConnectPromise === connectPromise) {
        globalForStore.__rotorcraftRedisConnectPromise = null;
      }
    });

  globalForStore.__rotorcraftRedisConnectPromise = connectPromise;
  return connectPromise;
}

export async function upstashRestCommand(command: (string | number)[]): Promise<any> {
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
  if (json && typeof json.error === "string" && json.error.length > 0) {
    throw new Error(`Upstash Redis command error: ${json.error}`);
  }
  return json?.result ?? null;
}

export function getStorageHealth(): StorageHealthInfo {
  const isVercel = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
  const pgUrl = getPostgresUrl();
  const tcpRedis = getTcpRedisUrl();
  const restRedis = getUpstashRestCredentials();

  if (pgUrl) {
    return {
      mode: "POSTGRES",
      durabilityLevel: "ACID_DATABASE",
      persistentAcrossDevices: true,
      providerLabel: "PostgreSQL ACID Database (Permanent Disk-Backed Storage)",
      isVercel,
      recommendation: "Optimal permanent storage: ACID PostgreSQL database is connected.",
    };
  }

  if (tcpRedis) {
    return {
      mode: "REDIS_CLOUD",
      durabilityLevel: "PERSISTENT_KEY_VALUE",
      persistentAcrossDevices: true,
      providerLabel: "Redis Cloud Store via REDIS_URL (Shared Across All Devices)",
      isVercel,
      recommendation:
        "Redis persists user hashes with no TTL until deleted. For guaranteed ACID disk durability with zero eviction/inactivity risk, connect a PostgreSQL database (Neon or Supabase) via DATABASE_URL / POSTGRES_URL — existing Redis users will auto-migrate.",
    };
  }

  if (restRedis) {
    return {
      mode: "UPSTASH_REDIS",
      durabilityLevel: "PERSISTENT_KEY_VALUE",
      persistentAcrossDevices: true,
      providerLabel: "Upstash Redis Cloud Store (Shared Across All Devices)",
      isVercel,
      recommendation:
        "Upstash Redis persists user hashes with no TTL until deleted. For relational ACID durability, backups, and zero memory-eviction risk, you can connect PostgreSQL (Neon or Supabase) via DATABASE_URL / POSTGRES_URL.",
    };
  }

  if (!isVercel) {
    return {
      mode: "LOCAL_DISK",
      durabilityLevel: "LOCAL_DISK",
      persistentAcrossDevices: true,
      providerLabel: "Local Server Disk Store (.data/)",
      isVercel: false,
      recommendation:
        "Local disk persists permanently on this machine. For production on Vercel, connect PostgreSQL (Neon/Supabase) via DATABASE_URL.",
    };
  }

  return {
    mode: "EPHEMERAL_TMP",
    durabilityLevel: "EPHEMERAL",
    persistentAcrossDevices: false,
    providerLabel: "Temporary Serverless Container Storage (/tmp)",
    isVercel: true,
    warning:
      "Connect a permanent database in Vercel (recommended: Neon/Supabase PostgreSQL via DATABASE_URL, or Redis via REDIS_URL / Upstash) and redeploy so Super Admin, ATO, and Student data persist permanently until deleted.",
    recommendation:
      "Action required: /tmp on Vercel is wiped on redeploys and cold starts. Attach Neon Postgres (free tier) or Supabase Postgres via Vercel Storage.",
  };
}

export async function inspectLiveStorageHealth(): Promise<StorageHealthInfo> {
  const base = getStorageHealth();

  if (base.mode === "POSTGRES") {
    try {
      const pool = await getPostgresPool();
      if (pool) {
        await ensurePostgresSchema(pool);
        const res = await pool.query<{ cnt: string }>(
          "SELECT COUNT(*)::text AS cnt FROM rotorcraft_users"
        );
        return {
          ...base,
          connected: true,
          storedUsersCount: parseInt(res.rows[0]?.cnt || "0", 10),
        };
      }
    } catch (err: any) {
      return {
        ...base,
        connected: false,
        warning: `PostgreSQL connection check failed: ${err?.message || "Unknown error"}`,
      };
    }
  }

  if (base.mode === "REDIS_CLOUD") {
    try {
      const client = await getConnectedRedisClient();
      if (client) {
        await client.ping();
        let evictionPolicy: string | null = null;
        try {
          const cfg = await client.configGet("maxmemory-policy");
          evictionPolicy =
            typeof cfg === "object" && cfg
              ? (cfg as Record<string, string>)["maxmemory-policy"] || null
              : null;
        } catch {
          // Some managed Redis plans restrict CONFIG GET; ignore safely
        }
        const hashLen = await client.hLen(`${KEY_PREFIX}users_hash`).catch(() => 0);
        const warning =
          evictionPolicy && evictionPolicy !== "noeviction"
            ? `Redis maxmemory-policy is "${evictionPolicy}" (not "noeviction"). If Redis hits its memory limit, keys could be evicted. Set eviction policy to "noeviction" or connect PostgreSQL (Neon/Supabase) via DATABASE_URL.`
            : undefined;
        return {
          ...base,
          connected: true,
          redisEvictionPolicy: evictionPolicy,
          storedUsersCount: hashLen > 0 ? hashLen : undefined,
          warning,
        };
      }
    } catch (err: any) {
      return {
        ...base,
        connected: false,
        warning: `Redis connection check failed: ${err?.message || "Unknown error"}`,
      };
    }
  }

  if (base.mode === "UPSTASH_REDIS") {
    try {
      const pong = await upstashRestCommand(["PING"]);
      const hashLen = await upstashRestCommand(["HLEN", `${KEY_PREFIX}users_hash`]).catch(() => 0);
      return {
        ...base,
        connected: Boolean(pong),
        storedUsersCount: typeof hashLen === "number" && hashLen > 0 ? hashLen : undefined,
      };
    } catch (err: any) {
      return {
        ...base,
        connected: false,
        warning: `Upstash Redis connection check failed: ${err?.message || "Unknown error"}`,
      };
    }
  }

  return {
    ...base,
    connected: base.mode === "LOCAL_DISK",
  };
}

export function readLocalSeedOrFile<T>(relativeFilePath: string, fallback: T): T {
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

export function writeLocalFileAtomic<T>(relativeFilePath: string, value: T): void {
  try {
    const file = resolveDataFile(relativeFilePath);
    const tmpFile = `${file}.${process.pid}.${Date.now()}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(value, null, 2), "utf-8");
    fs.renameSync(tmpFile, file);
  } catch (err) {
    // Fallback to direct write if rename across mounts ever fails
    try {
      const file = resolveDataFile(relativeFilePath);
      fs.writeFileSync(file, JSON.stringify(value, null, 2), "utf-8");
    } catch (fallbackErr) {
      console.error(`universalStore local write error (${relativeFilePath}):`, err, fallbackErr);
    }
  }
}

export function deleteLocalFile(relativeFilePath: string): void {
  try {
    const file = resolveDataFile(relativeFilePath);
    if (fs.existsSync(file)) {
      fs.unlinkSync(file);
    }
  } catch (err) {
    console.error(`universalStore local delete error (${relativeFilePath}):`, err);
  }
}

export async function migrateRedisKeyToPostgres(pool: Pool, storeKey: string): Promise<boolean> {
  const fullKey = `${KEY_PREFIX}${storeKey}`;
  try {
    let raw: string | null = null;
    if (getTcpRedisUrl()) {
      const rClient = await getConnectedRedisClient();
      raw = rClient ? await rClient.get(fullKey) : null;
    } else if (getUpstashRestCredentials()) {
      const res = await upstashRestCommand(["GET", fullKey]);
      raw = typeof res === "string" ? res : null;
    }
    if (typeof raw === "string" && raw.length > 0) {
      const parsed = JSON.parse(raw);
      await pool.query(
        `INSERT INTO rotorcraft_kv (store_key, value, updated_at)
         VALUES ($1, $2::jsonb, NOW())
         ON CONFLICT (store_key) DO NOTHING`,
        [storeKey, JSON.stringify(parsed)]
      );
      return true;
    }
  } catch (err) {
    console.warn(`migrateRedisKeyToPostgres skipped (${storeKey}):`, err);
  }
  return false;
}

/**
 * Universal server-side read:
 * 1. PostgreSQL (DATABASE_URL / POSTGRES_URL) -> durable ACID rotorcraft_kv table.
 * 2. Redis Cloud TCP (REDIS_URL / KV_URL).
 * 3. Upstash Redis REST (UPSTASH_REDIS_REST_URL + TOKEN or KV_REST_API_URL + TOKEN).
 * 4. Local server disk (.data/) or serverless /tmp fallback.
 */
export async function readUniversalStore<T>(
  storeKey: string,
  relativeFilePath: string,
  fallback: T,
  options?: { throwOnRedisError?: boolean; skipSeedWrite?: boolean }
): Promise<T> {
  const fullKey = `${KEY_PREFIX}${storeKey}`;

  // 1. Primary: PostgreSQL ACID Database
  if (getPostgresUrl()) {
    try {
      const pool = await getPostgresPool();
      if (pool) {
        await ensurePostgresSchema(pool);
        const res = await pool.query<{ value: T }>(
          "SELECT value FROM rotorcraft_kv WHERE store_key = $1",
          [storeKey]
        );
        if (res.rows.length > 0) {
          return res.rows[0].value as T;
        }
        // Optional migration from Redis if user just added Postgres alongside existing Redis
        let seed: T | null = null;
        let migratedFromRedis = false;
        if (getTcpRedisUrl()) {
          try {
            const rClient = await getConnectedRedisClient();
            const raw = rClient ? await rClient.get(fullKey) : null;
            if (typeof raw === "string" && raw.length > 0) {
              seed = JSON.parse(raw) as T;
              migratedFromRedis = true;
            }
          } catch {}
        } else if (getUpstashRestCredentials()) {
          try {
            const raw = await upstashRestCommand(["GET", fullKey]);
            if (typeof raw === "string" && raw.length > 0) {
              seed = JSON.parse(raw) as T;
              migratedFromRedis = true;
            }
          } catch {}
        }
        if (seed === null) {
          seed = readLocalSeedOrFile<T>(relativeFilePath, fallback);
        }
        if ((migratedFromRedis || !options?.skipSeedWrite) && seed !== null && seed !== undefined) {
          await pool.query(
            `INSERT INTO rotorcraft_kv (store_key, value, updated_at)
             VALUES ($1, $2::jsonb, NOW())
             ON CONFLICT (store_key) DO NOTHING`,
            [storeKey, JSON.stringify(seed)]
          );
        }
        return seed;
      }
    } catch (err) {
      console.error(`universalStore POSTGRES GET fallback (${storeKey}):`, err);
      if (options?.throwOnRedisError) {
        throw err;
      }
    }
  }

  // 2. Secondary: Official Redis TCP/TLS client (REDIS_URL)
  if (getTcpRedisUrl()) {
    try {
      const client = await getConnectedRedisClient();
      if (client) {
        const raw = await client.get(fullKey);
        if (typeof raw === "string" && raw.length > 0) {
          return JSON.parse(raw) as T;
        }
        const seed = readLocalSeedOrFile<T>(relativeFilePath, fallback);
        if (!options?.skipSeedWrite && seed !== null && seed !== undefined) {
          await client.set(fullKey, JSON.stringify(seed), { NX: true });
        }
        return seed;
      }
    } catch (err) {
      console.error(`universalStore REDIS_URL GET fallback (${storeKey}):`, err);
      if (options?.throwOnRedisError) {
        throw err;
      }
    }
  }

  // 3. Tertiary: Upstash Redis REST
  const creds = getUpstashRestCredentials();
  if (creds) {
    try {
      const raw = await upstashRestCommand(["GET", fullKey]);
      if (typeof raw === "string" && raw.length > 0) {
        return JSON.parse(raw) as T;
      }
      const seed = readLocalSeedOrFile<T>(relativeFilePath, fallback);
      if (!options?.skipSeedWrite && seed !== null && seed !== undefined) {
        await upstashRestCommand(["SET", fullKey, JSON.stringify(seed), "NX"]);
      }
      return seed;
    } catch (err) {
      console.error(`universalStore Upstash REST GET fallback (${storeKey}):`, err);
      if (options?.throwOnRedisError) {
        throw err;
      }
    }
  }

  // 4. Local disk / serverless /tmp fallback
  const localVal = readLocalSeedOrFile<T>(relativeFilePath, fallback);
  if (!options?.skipSeedWrite && localVal !== null && localVal !== undefined) {
    try {
      const file = resolveDataFile(relativeFilePath);
      if (!fs.existsSync(file)) {
        writeLocalFileAtomic(relativeFilePath, localVal);
      }
    } catch {}
  }
  return localVal;
}

/**
 * Universal server-side write:
 * Persists to configured cloud database (PostgreSQL, Redis TCP, or Upstash REST) with NO TTL
 * AND mirrors atomically to local server disk.
 * Throws if a configured cloud backend fails to write so callers never falsely report success.
 */
export async function writeUniversalStore<T>(
  storeKey: string,
  relativeFilePath: string,
  value: T
): Promise<void> {
  const fullKey = `${KEY_PREFIX}${storeKey}`;
  const serialized = JSON.stringify(value);

  if (getPostgresUrl()) {
    const pool = await getPostgresPool();
    if (!pool) {
      throw new Error(`PostgreSQL pool unavailable for key ${storeKey}`);
    }
    await ensurePostgresSchema(pool);
    await pool.query(
      `INSERT INTO rotorcraft_kv (store_key, value, updated_at)
       VALUES ($1, $2::jsonb, NOW())
       ON CONFLICT (store_key) DO UPDATE
       SET value = EXCLUDED.value, updated_at = NOW()`,
      [storeKey, serialized]
    );
  } else if (getTcpRedisUrl()) {
    const client = await getConnectedRedisClient();
    if (!client) {
      throw new Error(`Redis client unavailable for key ${storeKey}`);
    }
    await client.set(fullKey, serialized);
    await client.persist(fullKey).catch(() => {});
  } else if (getUpstashRestCredentials()) {
    await upstashRestCommand(["SET", fullKey, serialized]);
    await upstashRestCommand(["PERSIST", fullKey]).catch(() => {});
  }

  writeLocalFileAtomic(relativeFilePath, value);
}

/**
 * Permanently deletes a key from all configured stores (used on explicit user deletion).
 */
export async function deleteUniversalStoreKey(
  storeKey: string,
  relativeFilePath: string
): Promise<void> {
  const fullKey = `${KEY_PREFIX}${storeKey}`;

  if (getPostgresUrl()) {
    const pool = await getPostgresPool();
    if (pool) {
      await ensurePostgresSchema(pool);
      await pool.query("DELETE FROM rotorcraft_kv WHERE store_key = $1", [storeKey]);
    }
  }

  if (getTcpRedisUrl()) {
    try {
      const client = await getConnectedRedisClient();
      if (client) {
        await client.del(fullKey);
      }
    } catch (err) {
      console.error(`universalStore REDIS_URL DEL error (${storeKey}):`, err);
    }
  } else if (getUpstashRestCredentials()) {
    try {
      await upstashRestCommand(["DEL", fullKey]);
    } catch (err) {
      console.error(`universalStore Upstash REST DEL error (${storeKey}):`, err);
    }
  }

  deleteLocalFile(relativeFilePath);
}
