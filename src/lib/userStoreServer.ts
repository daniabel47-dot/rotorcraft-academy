import { DEMO_USER_IDS, INITIAL_USERS, SUPER_ADMIN_USER } from "@/lib/userManager";
import {
  KEY_PREFIX,
  deleteUniversalStoreKey,
  ensurePostgresSchema,
  getConnectedRedisClient,
  getPostgresPool,
  getPostgresUrl,
  getTcpRedisUrl,
  getUpstashRestCredentials,
  migrateRedisKeyToPostgres,
  readLocalSeedOrFile,
  upstashRestCommand,
  writeLocalFileAtomic,
  writeUniversalStore,
} from "@/lib/universalStore";
import { UserProfile, UserRole } from "@/types";
import { isUserCreatedByAto } from "@/lib/serverUserStore";

export const PERMANENT_EXPIRY_ISO = "2099-12-31T23:59:59Z";
const USERS_LEGACY_KEY = `${KEY_PREFIX}users`;
const USERS_HASH_KEY = `${KEY_PREFIX}users_hash`;
const DELETED_HASH_KEY = `${KEY_PREFIX}deleted_users_hash`;
const USERS_FILE = "users.json";
const DELETED_USERS_FILE = "deleted_users.json";

export interface DeletedUserTombstone {
  id: string;
  email?: string;
  deletedAt: string;
  deletedBy?: string;
}

export interface PermanentUserDirectory {
  users: UserProfile[];
  deletedMap: Record<string, DeletedUserTombstone>;
  deletedIds: string[];
}

// Single process-wide mutation lock shared by /api/users AND /api/profile
let userStoreMutationQueue: Promise<unknown> = Promise.resolve();
export function withUserStoreLock<T>(fn: () => Promise<T>): Promise<T> {
  const next = userStoreMutationQueue.then(fn, fn);
  userStoreMutationQueue = next.then(
    () => undefined,
    () => undefined
  );
  return next;
}

export function safeStorageId(userId: string): string {
  return userId.replace(/[^a-zA-Z0-9_-]/g, "_");
}

export function normalizePermanentUser(u: UserProfile): UserProfile {
  const accessUntilRevoked = u.access_until_revoked !== false;
  const cleanEmail = (u.email || "").trim().toLowerCase();
  const nowIso = new Date().toISOString();

  const normalized: UserProfile = {
    ...u,
    email: cleanEmail || u.email,
    access_until_revoked: accessUntilRevoked,
    access_expires_at: accessUntilRevoked
      ? PERMANENT_EXPIRY_ISO
      : u.access_expires_at || PERMANENT_EXPIRY_ISO,
    createdAt: u.createdAt || nowIso,
    updatedAt: u.updatedAt || u.lastLoginAt || u.createdAt || nowIso,
    isDemo: false,
  };

  if (normalized.role === "ADMIN") {
    delete normalized.assignedSubjects;
    delete normalized.splNumber;
    delete normalized.primaryHelicopter;
    delete normalized.student_flight_hours;
    delete normalized.targetExamDate;
    delete normalized.targetPassMark;
    delete normalized.readiness_status;
    delete normalized.cfiLicenseNumber;
    normalized.isSuperAto = true;
    normalized.access_until_revoked = true;
    normalized.access_expires_at = PERMANENT_EXPIRY_ISO;
    normalized.active_pass_type = normalized.active_pass_type || "ADMIN";
  } else if (normalized.role === "ATO_MANAGER") {
    normalized.student_seat_limit = normalized.student_seat_limit || 10;
    normalized.ato_seat_limit = normalized.ato_seat_limit || 20;
    normalized.canAccessLiveChat = false;
    normalized.canUseLiveSupportChat = true;
  } else {
    // All Students (including ATO-added & seat-approved students) always have Customer Support Chat access
    // and never have Support Team Console (admin) access.
    normalized.canAccessLiveChat = false;
    normalized.canUseLiveSupportChat = true;
  }

  return normalized;
}

function parseIsoMs(iso?: string): number {
  if (!iso) return 0;
  const ms = Date.parse(iso);
  return Number.isNaN(ms) ? 0 : ms;
}

/**
 * Deterministically merges an incoming user update into an existing stored user.
 * - Preserves tour completion monotonically (once completed, never regresses).
 * - If `respectTimestamp` is true and the incoming record is strictly older than the stored record,
 *   keeps the newer stored record so stale browser tabs never overwrite recent edits.
 */
export function mergeUserRecord(
  existing: UserProfile | undefined,
  incoming: UserProfile,
  options?: { respectTimestamp?: boolean }
): UserProfile {
  if (!existing) {
    return normalizePermanentUser({
      ...incoming,
      updatedAt: incoming.updatedAt || new Date().toISOString(),
    });
  }

  const existingMs = parseIsoMs(existing.updatedAt);
  const incomingMs = parseIsoMs(incoming.updatedAt);

  if (options?.respectTimestamp && existingMs > 0 && incomingMs > 0 && incomingMs < existingMs) {
    // Incoming payload is stale compared to server; preserve server fields + monotonic tour flag
    return normalizePermanentUser({
      ...existing,
      hasCompletedTour: Boolean(existing.hasCompletedTour || incoming.hasCompletedTour) || undefined,
      tourCompletedAt: existing.tourCompletedAt || incoming.tourCompletedAt,
    });
  }

  const nowIso = new Date().toISOString();
  const nextUpdatedMs = Math.max(Date.now(), existingMs + 1, incomingMs);
  return normalizePermanentUser({
    ...existing,
    ...incoming,
    createdAt: existing.createdAt || incoming.createdAt || nowIso,
    updatedAt: new Date(nextUpdatedMs).toISOString(),
    hasCompletedTour: Boolean(existing.hasCompletedTour || incoming.hasCompletedTour) || undefined,
    tourCompletedAt: existing.tourCompletedAt || incoming.tourCompletedAt,
  });
}

export function sanitizePermanentUsers(
  list: UserProfile[],
  deletedMap: Record<string, DeletedUserTombstone>
): UserProfile[] {
  const emailSeen = new Map<string, UserProfile>();

  for (const raw of list) {
    if (!raw || !raw.id || DEMO_USER_IDS.has(raw.id) || raw.isDemo) continue;
    // Never include explicitly deleted users (except primary Super Admin who cannot be deleted)
    if (raw.id !== SUPER_ADMIN_USER.id && deletedMap[raw.id]) continue;

    const cleanEmail = (raw.email || "").trim().toLowerCase();
    if (!cleanEmail) continue;

    const normalized = normalizePermanentUser(raw);
    const existing = emailSeen.get(cleanEmail);
    if (!existing) {
      emailSeen.set(cleanEmail, normalized);
    } else if (parseIsoMs(normalized.updatedAt) > parseIsoMs(existing.updatedAt)) {
      emailSeen.set(cleanEmail, normalized);
    }
  }

  const superEmail = SUPER_ADMIN_USER.email.toLowerCase();
  if (!emailSeen.has(superEmail)) {
    emailSeen.set(superEmail, normalizePermanentUser({ ...SUPER_ADMIN_USER }));
  }

  return Array.from(emailSeen.values());
}

function parseUpstashHashResult(raw: unknown): Record<string, string> {
  const out: Record<string, string> = {};
  if (!raw) return out;
  if (Array.isArray(raw)) {
    for (let i = 0; i + 1 < raw.length; i += 2) {
      const k = String(raw[i]);
      const v = String(raw[i + 1]);
      out[k] = v;
    }
  } else if (typeof raw === "object") {
    for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
      if (typeof v === "string") out[k] = v;
    }
  }
  return out;
}

async function readRedisUsersAndDeletedForMigration(): Promise<{
  users: UserProfile[];
  deletedMap: Record<string, DeletedUserTombstone>;
}> {
  const deletedMap: Record<string, DeletedUserTombstone> = {};
  const users: UserProfile[] = [];

  if (getTcpRedisUrl()) {
    try {
      const client = await getConnectedRedisClient();
      if (client) {
        const delHash = await client.hGetAll(DELETED_HASH_KEY);
        for (const [id, raw] of Object.entries(delHash)) {
          try {
            deletedMap[id] = JSON.parse(raw) as DeletedUserTombstone;
          } catch {}
        }
        const userHash = await client.hGetAll(USERS_HASH_KEY);
        if (Object.keys(userHash).length > 0) {
          for (const raw of Object.values(userHash)) {
            try {
              users.push(JSON.parse(raw) as UserProfile);
            } catch {}
          }
          return { users, deletedMap };
        }
        const legacyRaw = await client.get(USERS_LEGACY_KEY);
        if (typeof legacyRaw === "string" && legacyRaw.length > 0) {
          const parsed = JSON.parse(legacyRaw);
          if (Array.isArray(parsed)) {
            return { users: parsed as UserProfile[], deletedMap };
          }
        }
      }
    } catch {}
  } else if (getUpstashRestCredentials()) {
    try {
      const delRaw = await upstashRestCommand(["HGETALL", DELETED_HASH_KEY]);
      for (const [id, raw] of Object.entries(parseUpstashHashResult(delRaw))) {
        try {
          deletedMap[id] = JSON.parse(raw) as DeletedUserTombstone;
        } catch {}
      }
      const userRaw = await upstashRestCommand(["HGETALL", USERS_HASH_KEY]);
      const userEntries = parseUpstashHashResult(userRaw);
      if (Object.keys(userEntries).length > 0) {
        for (const raw of Object.values(userEntries)) {
          try {
            users.push(JSON.parse(raw) as UserProfile);
          } catch {}
        }
        return { users, deletedMap };
      }
      const legacyRaw = await upstashRestCommand(["GET", USERS_LEGACY_KEY]);
      if (typeof legacyRaw === "string" && legacyRaw.length > 0) {
        const parsed = JSON.parse(legacyRaw);
        if (Array.isArray(parsed)) {
          return { users: parsed as UserProfile[], deletedMap };
        }
      }
    } catch {}
  }

  return { users, deletedMap };
}

function readLocalUsersAndDeleted(): {
  users: UserProfile[];
  deletedMap: Record<string, DeletedUserTombstone>;
} {
  const localUsers = readLocalSeedOrFile<UserProfile[]>(USERS_FILE, INITIAL_USERS);
  const localDeleted = readLocalSeedOrFile<Record<string, DeletedUserTombstone>>(
    DELETED_USERS_FILE,
    {}
  );
  return {
    users: Array.isArray(localUsers) ? localUsers : [...INITIAL_USERS],
    deletedMap:
      localDeleted && typeof localDeleted === "object" && !Array.isArray(localDeleted)
        ? localDeleted
        : {},
  };
}

function mirrorLocalDirectory(
  users: UserProfile[],
  deletedMap: Record<string, DeletedUserTombstone>
): void {
  writeLocalFileAtomic(USERS_FILE, users);
  writeLocalFileAtomic(DELETED_USERS_FILE, deletedMap);
}

/**
 * Reads all permanent users (Super Admin, ATO, Student) and deletion tombstones from the
 * active authoritative backend (PostgreSQL > Redis Hash > Upstash Hash > Local Disk).
 */
export async function readPermanentUserDirectory(options?: {
  throwOnCloudError?: boolean;
}): Promise<PermanentUserDirectory> {
  // 1. PostgreSQL ACID Database
  if (getPostgresUrl()) {
    try {
      const pool = await getPostgresPool();
      if (!pool) throw new Error("PostgreSQL pool unavailable");
      await ensurePostgresSchema(pool);

      const [userRes, delRes] = await Promise.all([
        pool.query<{ data: UserProfile }>("SELECT data FROM rotorcraft_users ORDER BY created_at DESC"),
        pool.query<{ id: string; email: string | null; deleted_at: Date; deleted_by: string | null }>(
          "SELECT id, email, deleted_at, deleted_by FROM rotorcraft_deleted_users"
        ),
      ]);

      const deletedMap: Record<string, DeletedUserTombstone> = {};
      for (const row of delRes.rows) {
        deletedMap[row.id] = {
          id: row.id,
          email: row.email || undefined,
          deletedAt: row.deleted_at ? new Date(row.deleted_at).toISOString() : new Date().toISOString(),
          deletedBy: row.deleted_by || undefined,
        };
      }

      if (userRes.rows.length > 0) {
        const users = sanitizePermanentUsers(
          userRes.rows.map((r) => r.data),
          deletedMap
        );
        return { users, deletedMap, deletedIds: Object.keys(deletedMap) };
      }

      // First run on empty PostgreSQL: seamlessly migrate existing users from Redis or .data/users.json
      const migrated = await readRedisUsersAndDeletedForMigration();
      const localFallback = readLocalUsersAndDeleted();
      const seedDeleted = { ...localFallback.deletedMap, ...migrated.deletedMap };
      const seedUsers = sanitizePermanentUsers(
        migrated.users.length > 0 ? migrated.users : localFallback.users,
        seedDeleted
      );

      for (const tomb of Object.values(seedDeleted)) {
        await pool.query(
          `INSERT INTO rotorcraft_deleted_users (id, email, deleted_at, deleted_by)
           VALUES ($1, $2, $3, $4)
           ON CONFLICT (id) DO NOTHING`,
          [tomb.id, tomb.email || null, tomb.deletedAt, tomb.deletedBy || null]
        );
      }

      for (const u of seedUsers) {
        await pool.query(
          `INSERT INTO rotorcraft_users (id, email, role, data, created_at, updated_at)
           VALUES ($1, $2, $3, $4::jsonb, $5, $6)
           ON CONFLICT (id) DO NOTHING`,
          [u.id, u.email.toLowerCase(), u.role, JSON.stringify(u), u.createdAt, u.updatedAt]
        );
      }

      // If Redis is also configured during cutover, eagerly migrate all per-user profiles,
      // student telemetry, and platform stores into PostgreSQL in one shot so nothing is left behind.
      if (getTcpRedisUrl() || getUpstashRestCredentials()) {
        const kvKeysToMigrate = [
          "questions",
          "support_chat_state",
          "admin_notifications",
          "flagged_questions",
          "optional_subjects",
          "textbook_chapters",
          "knowledge_sources",
          ...seedUsers.flatMap((u) => {
            const safeId = safeStorageId(u.id);
            return [`profile:${safeId}`, `telemetry:${safeId}`];
          }),
        ];
        await Promise.allSettled(
          kvKeysToMigrate.map((k) => migrateRedisKeyToPostgres(pool, k))
        );
      }

      return { users: seedUsers, deletedMap: seedDeleted, deletedIds: Object.keys(seedDeleted) };
    } catch (err) {
      console.error("userStoreServer POSTGRES read error:", err);
      if (options?.throwOnCloudError) throw err;
    }
  }

  // 2. Redis Cloud TCP (Per-user atomic Hash)
  if (getTcpRedisUrl()) {
    try {
      const client = await getConnectedRedisClient();
      if (!client) throw new Error("Redis client unavailable");

      const [userHash, delHash] = await Promise.all([
        client.hGetAll(USERS_HASH_KEY),
        client.hGetAll(DELETED_HASH_KEY),
      ]);

      const deletedMap: Record<string, DeletedUserTombstone> = {};
      for (const [id, raw] of Object.entries(delHash)) {
        try {
          deletedMap[id] = JSON.parse(raw) as DeletedUserTombstone;
        } catch {}
      }

      if (Object.keys(userHash).length > 0) {
        const rawUsers: UserProfile[] = [];
        for (const raw of Object.values(userHash)) {
          try {
            rawUsers.push(JSON.parse(raw) as UserProfile);
          } catch {}
        }
        const users = sanitizePermanentUsers(rawUsers, deletedMap);
        return { users, deletedMap, deletedIds: Object.keys(deletedMap) };
      }

      // Auto-migrate from legacy rotorcraft:v1:users JSON array or bundled .data/users.json
      let seedSource: UserProfile[] = INITIAL_USERS;
      const legacyRaw = await client.get(USERS_LEGACY_KEY);
      if (typeof legacyRaw === "string" && legacyRaw.length > 0) {
        try {
          const parsed = JSON.parse(legacyRaw);
          if (Array.isArray(parsed)) seedSource = parsed as UserProfile[];
        } catch {}
      } else {
        const local = readLocalUsersAndDeleted();
        seedSource = local.users;
        Object.assign(deletedMap, local.deletedMap);
      }

      const seedUsers = sanitizePermanentUsers(seedSource, deletedMap);
      const hashPayload: Record<string, string> = {};
      for (const u of seedUsers) {
        hashPayload[u.id] = JSON.stringify(u);
      }
      if (Object.keys(hashPayload).length > 0) {
        await client.hSet(USERS_HASH_KEY, hashPayload);
        await client.persist(USERS_HASH_KEY).catch(() => {});
      }
      if (Object.keys(deletedMap).length > 0) {
        const delPayload: Record<string, string> = {};
        for (const [id, tomb] of Object.entries(deletedMap)) {
          delPayload[id] = JSON.stringify(tomb);
        }
        await client.hSet(DELETED_HASH_KEY, delPayload);
        await client.persist(DELETED_HASH_KEY).catch(() => {});
      }
      await client.set(USERS_LEGACY_KEY, JSON.stringify(seedUsers));
      await client.persist(USERS_LEGACY_KEY).catch(() => {});

      return { users: seedUsers, deletedMap, deletedIds: Object.keys(deletedMap) };
    } catch (err) {
      console.error("userStoreServer REDIS_URL read error:", err);
      if (options?.throwOnCloudError) throw err;
    }
  }

  // 3. Upstash Redis REST (Per-user atomic Hash)
  if (getUpstashRestCredentials()) {
    try {
      const [userRaw, delRaw] = await Promise.all([
        upstashRestCommand(["HGETALL", USERS_HASH_KEY]),
        upstashRestCommand(["HGETALL", DELETED_HASH_KEY]),
      ]);

      const deletedMap: Record<string, DeletedUserTombstone> = {};
      for (const [id, raw] of Object.entries(parseUpstashHashResult(delRaw))) {
        try {
          deletedMap[id] = JSON.parse(raw) as DeletedUserTombstone;
        } catch {}
      }

      const userEntries = parseUpstashHashResult(userRaw);
      if (Object.keys(userEntries).length > 0) {
        const rawUsers: UserProfile[] = [];
        for (const raw of Object.values(userEntries)) {
          try {
            rawUsers.push(JSON.parse(raw) as UserProfile);
          } catch {}
        }
        const users = sanitizePermanentUsers(rawUsers, deletedMap);
        return { users, deletedMap, deletedIds: Object.keys(deletedMap) };
      }

      // Auto-migrate from legacy rotorcraft:v1:users JSON string or .data/users.json
      let seedSource: UserProfile[] = INITIAL_USERS;
      const legacyRaw = await upstashRestCommand(["GET", USERS_LEGACY_KEY]);
      if (typeof legacyRaw === "string" && legacyRaw.length > 0) {
        try {
          const parsed = JSON.parse(legacyRaw);
          if (Array.isArray(parsed)) seedSource = parsed as UserProfile[];
        } catch {}
      } else {
        const local = readLocalUsersAndDeleted();
        seedSource = local.users;
        Object.assign(deletedMap, local.deletedMap);
      }

      const seedUsers = sanitizePermanentUsers(seedSource, deletedMap);
      for (const u of seedUsers) {
        await upstashRestCommand(["HSET", USERS_HASH_KEY, u.id, JSON.stringify(u)]);
      }
      await upstashRestCommand(["PERSIST", USERS_HASH_KEY]).catch(() => {});
      for (const [id, tomb] of Object.entries(deletedMap)) {
        await upstashRestCommand(["HSET", DELETED_HASH_KEY, id, JSON.stringify(tomb)]);
      }
      await upstashRestCommand(["PERSIST", DELETED_HASH_KEY]).catch(() => {});
      await upstashRestCommand(["SET", USERS_LEGACY_KEY, JSON.stringify(seedUsers)]);
      await upstashRestCommand(["PERSIST", USERS_LEGACY_KEY]).catch(() => {});

      return { users: seedUsers, deletedMap, deletedIds: Object.keys(deletedMap) };
    } catch (err) {
      console.error("userStoreServer Upstash REST read error:", err);
      if (options?.throwOnCloudError) throw err;
    }
  }

  // 4. Local Disk / Ephemeral /tmp fallback
  const local = readLocalUsersAndDeleted();
  const users = sanitizePermanentUsers(local.users, local.deletedMap);
  return { users, deletedMap: local.deletedMap, deletedIds: Object.keys(local.deletedMap) };
}

/**
 * Atomically upserts one or more users (Super Admin, ATO, Student) into the permanent store.
 * - Rejects / ignores tombstoned deleted user IDs so stale browsers can NEVER resurrect deleted users.
 * - Uses row-level upserts on PostgreSQL and field-level HSET on Redis so concurrent writes across
 *   multiple Vercel serverless containers NEVER clobber each other!
 */
export async function upsertPermanentUsers(
  incomingUsers: UserProfile[],
  options?: {
    respectTimestamp?: boolean;
    syncProfiles?: boolean;
    actorId?: string;
    actorRole?: UserRole;
  }
): Promise<{
  users: UserProfile[];
  deletedIds: string[];
  upserted: UserProfile[];
  rejectedDeletedIds: string[];
}> {
  return withUserStoreLock(async () => {
    const dir = await readPermanentUserDirectory({ throwOnCloudError: true });
    const byId = new Map<string, UserProfile>();
    const byEmail = new Map<string, UserProfile>();

    for (const u of dir.users) {
      byId.set(u.id, u);
      byEmail.set(u.email.trim().toLowerCase(), u);
    }

    // Resolve authoritative actor role from permanent directory when actorId is supplied
    const resolvedActorRole: UserRole | undefined =
      (options?.actorId ? byId.get(options.actorId)?.role : undefined) || options?.actorRole;
    const isAtoActor = resolvedActorRole === "ATO_MANAGER";
    const isNonAdminActor = Boolean(resolvedActorRole && resolvedActorRole !== "ADMIN");

    const upsertedMap = new Map<string, UserProfile>();
    const rejectedDeletedIds: string[] = [];

    for (const raw of incomingUsers) {
      if (!raw || !raw.id || DEMO_USER_IDS.has(raw.id) || raw.isDemo) continue;

      if (raw.id !== SUPER_ADMIN_USER.id && dir.deletedMap[raw.id]) {
        rejectedDeletedIds.push(raw.id);
        continue;
      }

      const cleanEmail = (raw.email || "").trim().toLowerCase();
      if (!cleanEmail) continue;

      // Match existing by id or unique email
      const existingById = byId.get(raw.id);
      const existingByEmail = byEmail.get(cleanEmail);
      const existing = existingById || existingByEmail;

      // Preserve canonical ID if matched by email (prevents duplicate rows for same email)
      let canonicalIncoming: UserProfile = existing
        ? { ...raw, id: existing.id, email: cleanEmail }
        : { ...raw, email: cleanEmail };

      const allCurrentUsers = Array.from(byId.values());
      const createdByAto = isAtoActor || isUserCreatedByAto(canonicalIncoming, allCurrentUsers);

      if (existing) {
        // STRICT GOVERNANCE:
        // - `canAccessLiveChat` (Customer Support Team access for Super Admins) can ONLY be toggled by a Super Admin.
        //   ATOs / non-Admins can NEVER grant or remove it, and non-ADMIN users always have it false.
        // - `canUseLiveSupportChat` (customer-facing Support Chat button) is ALWAYS true for Students & ATOs.
        const nextCanAccessLiveChat = isNonAdminActor
          ? existing.canAccessLiveChat
          : canonicalIncoming.role === "ADMIN"
          ? canonicalIncoming.canAccessLiveChat !== undefined
            ? Boolean(canonicalIncoming.canAccessLiveChat)
            : existing.canAccessLiveChat
          : false;
        const nextCanUseLiveSupportChat = canonicalIncoming.role === "ADMIN" ? false : true;

        canonicalIncoming = {
          ...canonicalIncoming,
          canAccessLiveChat: nextCanAccessLiveChat,
          canUseLiveSupportChat: nextCanUseLiveSupportChat,
        };
      } else {
        // New user creation:
        // - Only a Super Admin creating an ADMIN can enable `canAccessLiveChat` (Customer Support Team).
        // - All Students & ATOs (including ATO-added users) always have Customer Support Chat enabled (`canUseLiveSupportChat: true`).
        canonicalIncoming = {
          ...canonicalIncoming,
          canAccessLiveChat:
            !createdByAto && !isNonAdminActor && canonicalIncoming.role === "ADMIN"
              ? Boolean(canonicalIncoming.canAccessLiveChat)
              : false,
          canUseLiveSupportChat: canonicalIncoming.role === "ADMIN" ? false : true,
          createdByRole: canonicalIncoming.createdByRole || resolvedActorRole,
        };
      }

      const merged = mergeUserRecord(existing, canonicalIncoming, {
        respectTimestamp: options?.respectTimestamp,
      });

      // If email changed on an existing user, clear the old email index entry
      if (existing && existing.email.trim().toLowerCase() !== merged.email.trim().toLowerCase()) {
        byEmail.delete(existing.email.trim().toLowerCase());
      }

      byId.set(merged.id, merged);
      byEmail.set(merged.email.trim().toLowerCase(), merged);
      upsertedMap.set(merged.id, merged);
    }

    const upserted = Array.from(upsertedMap.values());
    const finalUsers = sanitizePermanentUsers(Array.from(byId.values()), dir.deletedMap);

    // Persist atomically to configured backend (NO silent error swallowing!)
    if (upserted.length > 0) {
      if (getPostgresUrl()) {
        const pool = await getPostgresPool();
        if (!pool) throw new Error("PostgreSQL pool unavailable");
        await ensurePostgresSchema(pool);
        for (const u of upserted) {
          await pool.query(
            `INSERT INTO rotorcraft_users (id, email, role, data, created_at, updated_at)
             VALUES ($1, $2, $3, $4::jsonb, $5, $6)
             ON CONFLICT (id) DO UPDATE
             SET email = EXCLUDED.email,
                 role = EXCLUDED.role,
                 data = EXCLUDED.data,
                 updated_at = EXCLUDED.updated_at`,
            [u.id, u.email.toLowerCase(), u.role, JSON.stringify(u), u.createdAt, u.updatedAt]
          );
        }
      } else if (getTcpRedisUrl()) {
        const client = await getConnectedRedisClient();
        if (!client) throw new Error("Redis client unavailable");
        const hashUpdates: Record<string, string> = {};
        for (const u of upserted) {
          hashUpdates[u.id] = JSON.stringify(u);
        }
        await client.hSet(USERS_HASH_KEY, hashUpdates);
        await client.persist(USERS_HASH_KEY).catch(() => {});
        // Re-read authoritative hash so the mirrored legacy JSON array includes any concurrent HSETs
        const freshHash = await client.hGetAll(USERS_HASH_KEY);
        const freshUsers = sanitizePermanentUsers(
          Object.values(freshHash)
            .map((raw) => {
              try {
                return JSON.parse(raw) as UserProfile;
              } catch {
                return null;
              }
            })
            .filter((u): u is UserProfile => Boolean(u)),
          dir.deletedMap
        );
        await client.set(USERS_LEGACY_KEY, JSON.stringify(freshUsers));
        await client.persist(USERS_LEGACY_KEY).catch(() => {});
        mirrorLocalDirectory(freshUsers, dir.deletedMap);
        if (options?.syncProfiles) {
          for (const u of upserted) {
            const safeId = safeStorageId(u.id);
            await writeUniversalStore(`profile:${safeId}`, `profiles/${safeId}.json`, u);
          }
        }
        return {
          users: freshUsers,
          deletedIds: dir.deletedIds,
          upserted,
          rejectedDeletedIds,
        };
      } else if (getUpstashRestCredentials()) {
        for (const u of upserted) {
          await upstashRestCommand(["HSET", USERS_HASH_KEY, u.id, JSON.stringify(u)]);
        }
        await upstashRestCommand(["PERSIST", USERS_HASH_KEY]).catch(() => {});
        const freshRaw = await upstashRestCommand(["HGETALL", USERS_HASH_KEY]);
        const freshUsers = sanitizePermanentUsers(
          Object.values(parseUpstashHashResult(freshRaw))
            .map((raw) => {
              try {
                return JSON.parse(raw) as UserProfile;
              } catch {
                return null;
              }
            })
            .filter((u): u is UserProfile => Boolean(u)),
          dir.deletedMap
        );
        await upstashRestCommand(["SET", USERS_LEGACY_KEY, JSON.stringify(freshUsers)]);
        await upstashRestCommand(["PERSIST", USERS_LEGACY_KEY]).catch(() => {});
        mirrorLocalDirectory(freshUsers, dir.deletedMap);
        if (options?.syncProfiles) {
          for (const u of upserted) {
            const safeId = safeStorageId(u.id);
            await writeUniversalStore(`profile:${safeId}`, `profiles/${safeId}.json`, u);
          }
        }
        return {
          users: freshUsers,
          deletedIds: dir.deletedIds,
          upserted,
          rejectedDeletedIds,
        };
      }
    }

    mirrorLocalDirectory(finalUsers, dir.deletedMap);

    if (options?.syncProfiles && upserted.length > 0) {
      for (const u of upserted) {
        const safeId = safeStorageId(u.id);
        await writeUniversalStore(`profile:${safeId}`, `profiles/${safeId}.json`, u);
      }
    }

    return {
      users: finalUsers,
      deletedIds: dir.deletedIds,
      upserted,
      rejectedDeletedIds,
    };
  });
}

/**
 * Permanently deletes a user (Super Admin, ATO, or Student — except Primary Super Admin),
 * records a permanent tombstone so stale clients can NEVER resurrect them, and cascade-deletes
 * their standalone profile and telemetry records.
 */
export async function deletePermanentUser(
  userId: string,
  deletedBy?: string
): Promise<{
  users: UserProfile[];
  deletedIds: string[];
  tombstone: DeletedUserTombstone;
}> {
  if (!userId || userId === SUPER_ADMIN_USER.id) {
    throw new Error("Primary Super Admin cannot be deleted.");
  }

  return withUserStoreLock(async () => {
    const dir = await readPermanentUserDirectory({ throwOnCloudError: true });
    const target = dir.users.find((u) => u.id === userId);
    const tombstone: DeletedUserTombstone = {
      id: userId,
      email: target?.email?.trim().toLowerCase(),
      deletedAt: new Date().toISOString(),
      deletedBy: deletedBy || undefined,
    };

    const nextDeletedMap: Record<string, DeletedUserTombstone> = {
      ...dir.deletedMap,
      [userId]: tombstone,
    };
    const safeId = safeStorageId(userId);

    if (getPostgresUrl()) {
      const pool = await getPostgresPool();
      if (!pool) throw new Error("PostgreSQL pool unavailable");
      await ensurePostgresSchema(pool);
      const pgClient = await pool.connect();
      try {
        await pgClient.query("BEGIN");
        await pgClient.query("DELETE FROM rotorcraft_users WHERE id = $1", [userId]);
        await pgClient.query(
          `INSERT INTO rotorcraft_deleted_users (id, email, deleted_at, deleted_by)
           VALUES ($1, $2, $3, $4)
           ON CONFLICT (id) DO UPDATE
           SET email = EXCLUDED.email, deleted_at = EXCLUDED.deleted_at, deleted_by = EXCLUDED.deleted_by`,
          [tombstone.id, tombstone.email || null, tombstone.deletedAt, tombstone.deletedBy || null]
        );
        await pgClient.query("DELETE FROM rotorcraft_kv WHERE store_key = ANY($1::text[])", [
          [`profile:${safeId}`, `telemetry:${safeId}`],
        ]);
        await pgClient.query("COMMIT");
      } catch (err) {
        await pgClient.query("ROLLBACK").catch(() => {});
        throw err;
      } finally {
        pgClient.release();
      }
    } else if (getTcpRedisUrl()) {
      const client = await getConnectedRedisClient();
      if (!client) throw new Error("Redis client unavailable");
      await client.hDel(USERS_HASH_KEY, userId);
      await client.hSet(DELETED_HASH_KEY, userId, JSON.stringify(tombstone));
      await client.persist(DELETED_HASH_KEY).catch(() => {});
    } else if (getUpstashRestCredentials()) {
      await upstashRestCommand(["HDEL", USERS_HASH_KEY, userId]);
      await upstashRestCommand(["HSET", DELETED_HASH_KEY, userId, JSON.stringify(tombstone)]);
      await upstashRestCommand(["PERSIST", DELETED_HASH_KEY]).catch(() => {});
    }

    // Cascade-delete standalone profile & telemetry across all stores + local files
    await deleteUniversalStoreKey(`profile:${safeId}`, `profiles/${safeId}.json`);
    await deleteUniversalStoreKey(`telemetry:${safeId}`, `telemetry/${safeId}.json`);

    // Re-read / compute authoritative remaining list and mirror to legacy key + local disk
    let remainingUsers = sanitizePermanentUsers(
      dir.users.filter((u) => u.id !== userId),
      nextDeletedMap
    );

    if (getTcpRedisUrl()) {
      const client = await getConnectedRedisClient();
      if (client) {
        const freshHash = await client.hGetAll(USERS_HASH_KEY);
        remainingUsers = sanitizePermanentUsers(
          Object.values(freshHash)
            .map((raw) => {
              try {
                return JSON.parse(raw) as UserProfile;
              } catch {
                return null;
              }
            })
            .filter((u): u is UserProfile => Boolean(u)),
          nextDeletedMap
        );
        await client.set(USERS_LEGACY_KEY, JSON.stringify(remainingUsers));
        await client.persist(USERS_LEGACY_KEY).catch(() => {});
      }
    } else if (getUpstashRestCredentials()) {
      const freshRaw = await upstashRestCommand(["HGETALL", USERS_HASH_KEY]);
      remainingUsers = sanitizePermanentUsers(
        Object.values(parseUpstashHashResult(freshRaw))
          .map((raw) => {
            try {
              return JSON.parse(raw) as UserProfile;
            } catch {
              return null;
            }
          })
          .filter((u): u is UserProfile => Boolean(u)),
        nextDeletedMap
      );
      await upstashRestCommand(["SET", USERS_LEGACY_KEY, JSON.stringify(remainingUsers)]);
      await upstashRestCommand(["PERSIST", USERS_LEGACY_KEY]).catch(() => {});
    }

    mirrorLocalDirectory(remainingUsers, nextDeletedMap);

    return {
      users: remainingUsers,
      deletedIds: Object.keys(nextDeletedMap),
      tombstone,
    };
  });
}

export async function isUserDeletedOnServer(userId: string): Promise<boolean> {
  if (!userId || userId === SUPER_ADMIN_USER.id) return false;
  const dir = await readPermanentUserDirectory();
  return Boolean(dir.deletedMap[userId]);
}
