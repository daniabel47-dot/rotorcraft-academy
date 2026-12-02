import { NextResponse } from "next/server";
import {
  claimDeviceSession,
  releaseDeviceSession,
  validateAndHeartbeatSession,
} from "@/lib/sessionServer";

export const dynamic = "force-dynamic";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
  Pragma: "no-cache",
  Expires: "0",
};

function jsonResponse(payload: unknown, status = 200) {
  return NextResponse.json(payload, { status, headers: NO_STORE_HEADERS });
}

export async function POST(request: Request) {
  try {
    // Support both application/json and navigator.sendBeacon text/plain JSON bodies
    const rawText = await request.text();
    const body = rawText ? JSON.parse(rawText) : {};
    const action = String(body?.action || "").toLowerCase();

    if (action === "login") {
      const userId = String(body?.userId || "").trim();
      const email = String(body?.email || "").trim().toLowerCase();
      const deviceId = String(body?.deviceId || "").trim();
      const deviceLabel = String(body?.deviceLabel || "Web Browser").trim();
      const forceTakeover = Boolean(body?.forceTakeover);

      if (!userId || !deviceId) {
        return jsonResponse({ error: "userId and deviceId are required." }, 400);
      }

      const result = await claimDeviceSession({
        userId,
        email,
        deviceId,
        deviceLabel,
        forceTakeover,
      });

      if (!result.ok) {
        return jsonResponse(
          {
            ok: false,
            code: result.code,
            error: `This account is already signed in on another device (${result.activeSession.deviceLabel}). Only 1 active device is allowed at a time.`,
            activeDeviceLabel: result.activeSession.deviceLabel,
            activeSignedInAt: result.activeSession.signedInAt,
            activeLastSeenAt: result.activeSession.lastSeenAt,
          },
          409
        );
      }

      return jsonResponse({
        ok: true,
        session: result.session,
        tookOverOtherDevice: result.tookOverOtherDevice,
      });
    }

    if (action === "heartbeat") {
      const userId = String(body?.userId || "").trim();
      const sessionId = String(body?.sessionId || "").trim();
      const deviceId = String(body?.deviceId || "").trim();

      if (!userId || !deviceId) {
        return jsonResponse({ valid: false, reason: "NO_ACTIVE_SESSION" }, 400);
      }

      const result = await validateAndHeartbeatSession({
        userId,
        sessionId,
        deviceId,
      });

      return jsonResponse(result, 200);
    }

    if (action === "logout") {
      const userId = String(body?.userId || "").trim();
      const sessionId = String(body?.sessionId || "").trim();
      const deviceId = String(body?.deviceId || "").trim();

      if (!userId) {
        return jsonResponse({ released: false }, 200);
      }

      const result = await releaseDeviceSession({ userId, sessionId, deviceId });
      return jsonResponse(result, 200);
    }

    return jsonResponse({ error: "Unsupported session action." }, 400);
  } catch (err: any) {
    console.error("POST /api/session error:", err);
    return jsonResponse(
      { error: err?.message || "Failed to process session request." },
      500
    );
  }
}
