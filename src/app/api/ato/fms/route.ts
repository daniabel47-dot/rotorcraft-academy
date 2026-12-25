import crypto from "crypto";
import { NextResponse } from "next/server";
import { readUniversalStore, writeUniversalStore } from "@/lib/universalStore";
import {
  SCHOOLS_FILE_NAME,
  SCHOOLS_STORE_KEY,
  isSchoolNameMatch,
  normalizeRegisteredSchool,
} from "@/lib/schoolManager";
import { getPackageEntitlements } from "@/lib/packageEntitlements";
import { readPermanentUserDirectory } from "@/lib/userStoreServer";
import { FmsApiKeyRecord, FmsIntegrationConfig, RegisteredSchool } from "@/types";

export const dynamic = "force-dynamic";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
  Pragma: "no-cache",
  Expires: "0",
};

function jsonResponse(payload: unknown, status = 200) {
  return NextResponse.json(payload, { status, headers: NO_STORE_HEADERS });
}

function hashApiKey(rawKey: string): string {
  return crypto.createHash("sha256").update(rawKey).digest("hex");
}

export async function POST(request: Request) {
  let body: any;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: "Invalid JSON payload." }, 400);
  }

  try {
    const action = String(body?.action || "").toLowerCase();
    const schoolId = String(body?.schoolId || "").trim();
    const schoolName = String(body?.schoolName || "").trim();
    const actorId = String(body?.actorId || "").trim();

    const rawSchools = await readUniversalStore<RegisteredSchool[]>(
      SCHOOLS_STORE_KEY,
      SCHOOLS_FILE_NAME,
      []
    );
    const schools = (Array.isArray(rawSchools) ? rawSchools : [])
      .map((s) => normalizeRegisteredSchool(s))
      .filter((s): s is RegisteredSchool => Boolean(s));

    const dir = await readPermanentUserDirectory({ throwOnCloudError: false }).catch(() => ({
      users: [],
      deletedIds: [],
    }));
    const actor = actorId ? dir.users.find((u) => u.id === actorId) : undefined;

    const idx = schools.findIndex(
      (s) =>
        (schoolId && s.id === schoolId) ||
        (schoolName && (isSchoolNameMatch(s.displayName, schoolName) || isSchoolNameMatch(s.name, schoolName)))
    );

    if (idx === -1) {
      return jsonResponse({ error: "Registered flight school not found." }, 404);
    }

    const school = schools[idx];
    const entitlements = getPackageEntitlements(actor, school);
    if (!entitlements.features.fmsApiIntegration) {
      return jsonResponse(
        {
          error:
            "API Integration with School Flight Management Systems (FMS) requires the Academy Enterprise package.",
          packageRestricted: true,
          requiredPackage: "ATO_ENTERPRISE",
        },
        403
      );
    }

    const currentConfig: FmsIntegrationConfig = school.fmsIntegration || {
      enabled: true,
      webhookEvents: ["student.enrolled", "student.cleared", "student.graduated"],
      apiKeys: [],
    };

    if (action === "generate_key") {
      const label = String(body?.label || "Primary FMS Key").trim().slice(0, 60);
      const rawKey = `rca_live_${crypto.randomBytes(24).toString("hex")}`;
      const newRecord: FmsApiKeyRecord = {
        id: `fmskey_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        label,
        keyPrefix: rawKey.slice(0, 16) + "…",
        keyHash: hashApiKey(rawKey),
        createdAt: new Date().toISOString(),
      };
      const updatedConfig: FmsIntegrationConfig = {
        ...currentConfig,
        enabled: true,
        apiKeys: [newRecord, ...(currentConfig.apiKeys || [])],
      };
      schools[idx] = {
        ...school,
        fmsIntegration: updatedConfig,
        updatedAt: new Date().toISOString(),
      };
      await writeUniversalStore(SCHOOLS_STORE_KEY, SCHOOLS_FILE_NAME, schools);
      return jsonResponse({
        success: true,
        plaintextKey: rawKey,
        keyRecord: newRecord,
        fmsIntegration: updatedConfig,
        school: schools[idx],
      });
    }

    if (action === "revoke_key") {
      const keyId = String(body?.keyId || "").trim();
      const updatedConfig: FmsIntegrationConfig = {
        ...currentConfig,
        apiKeys: (currentConfig.apiKeys || []).map((k) =>
          k.id === keyId ? { ...k, revokedAt: new Date().toISOString() } : k
        ),
      };
      schools[idx] = {
        ...school,
        fmsIntegration: updatedConfig,
        updatedAt: new Date().toISOString(),
      };
      await writeUniversalStore(SCHOOLS_STORE_KEY, SCHOOLS_FILE_NAME, schools);
      return jsonResponse({ success: true, fmsIntegration: updatedConfig, school: schools[idx] });
    }

    if (action === "update_webhook") {
      const webhookUrl = String(body?.webhookUrl || "").trim();
      const webhookEvents = Array.isArray(body?.webhookEvents)
        ? body.webhookEvents
        : currentConfig.webhookEvents || ["student.enrolled", "student.cleared"];
      const updatedConfig: FmsIntegrationConfig = {
        ...currentConfig,
        enabled: body?.enabled !== undefined ? Boolean(body.enabled) : true,
        webhookUrl: webhookUrl || undefined,
        webhookEvents,
      };
      schools[idx] = {
        ...school,
        fmsIntegration: updatedConfig,
        updatedAt: new Date().toISOString(),
      };
      await writeUniversalStore(SCHOOLS_STORE_KEY, SCHOOLS_FILE_NAME, schools);
      return jsonResponse({ success: true, fmsIntegration: updatedConfig, school: schools[idx] });
    }

    if (action === "test_webhook") {
      const nowIso = new Date().toISOString();
      const updatedConfig: FmsIntegrationConfig = {
        ...currentConfig,
        lastWebhookTestAt: nowIso,
        lastWebhookStatus: currentConfig.webhookUrl
          ? "200 OK (Simulated test event queued)"
          : "No webhook URL configured",
      };
      schools[idx] = {
        ...school,
        fmsIntegration: updatedConfig,
        updatedAt: nowIso,
      };
      await writeUniversalStore(SCHOOLS_STORE_KEY, SCHOOLS_FILE_NAME, schools);
      return jsonResponse({
        success: true,
        fmsIntegration: updatedConfig,
        school: schools[idx],
      });
    }

    return jsonResponse({ error: "Unsupported FMS action." }, 400);
  } catch (err: any) {
    console.error("POST /api/ato/fms error:", err);
    return jsonResponse({ error: err?.message || "Failed to update FMS configuration." }, 500);
  }
}
