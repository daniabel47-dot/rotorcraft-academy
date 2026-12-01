import { UserProfile } from "@/types";

/**
 * Shared server-side serialization queue for all universal user & profile store mutations.
 * Prevents concurrent POST /api/users and POST /api/profile requests (such as ATO CSV imports
 * or single-user provisioning) from racing and overwriting newly added users.
 */
let sharedUserStoreQueue: Promise<unknown> = Promise.resolve();

export function withUserStoreLock<T>(fn: () => Promise<T>): Promise<T> {
  const next = sharedUserStoreQueue.then(fn, fn);
  sharedUserStoreQueue = next.then(
    () => undefined,
    () => undefined
  );
  return next;
}

/**
 * Returns true if the user was added/provisioned by an ATO Manager.
 */
export function isUserCreatedByAto(
  user: UserProfile,
  allUsers: UserProfile[] = []
): boolean {
  if (!user) return false;
  if (user.createdByRole === "ATO_MANAGER") return true;
  if (user.createdBy) {
    const creator = allUsers.find((u) => u && u.id === user.createdBy);
    if (creator && creator.role === "ATO_MANAGER") {
      return true;
    }
  }
  return false;
}

export const DANI_SUPER_ADMIN_ID = "usr_super_admin_dani";
export const DANI_SUPER_ADMIN_EMAIL = "daniabel47@gmail.com";

/**
 * Server-side permission check for whether an Admin / Super Admin is part of the
 * Customer Support Team (Live Chat turned ON).
 *
 * Rules:
 * - Must have role === "ADMIN" and not be REVOKED or SUSPENDED.
 * - Dani Abel defaults to enabled unless explicitly toggled false.
 * - Any other Super Admin is part of the Customer Support Team when `canAccessLiveChat === true`
 *   and can chat live with users regarding issues and create issue tickets for Dani.
 */
export function canAdminAccessLiveSupportTeam(
  user?: UserProfile | null
): boolean {
  if (!user) return false;
  if (user.role !== "ADMIN") return false;
  if (user.status === "REVOKED" || user.status === "SUSPENDED") return false;
  const isDani =
    user.id === DANI_SUPER_ADMIN_ID ||
    (user.email || "").trim().toLowerCase() === DANI_SUPER_ADMIN_EMAIL;
  if (isDani) {
    return user.canAccessLiveChat !== false;
  }
  return user.canAccessLiveChat === true;
}

/**
 * Server-side permission check for whether a user is allowed to use the
 * customer-facing Live Support Chat widget.
 *
 * Rules:
 * - ALL Students and ATO Managers (including ATO-added and seat-approved students)
 *   ALWAYS have access to the Customer Support Chat button so they can always
 *   reach Customer Support regarding issues.
 * - Super Admins with Live Chat turned ON (`canAccessLiveChat === true`) are part of
 *   the Customer Support Team and use `/admin/support-chat` rather than the customer widget.
 * - Super Admins with Live Chat turned OFF may still message Customer Support.
 */
export function canUserUseLiveSupportChat(
  user: UserProfile,
  _allUsers: UserProfile[] = []
): boolean {
  if (!user) return false;
  if (user.role === "ADMIN") {
    return !canAdminAccessLiveSupportTeam(user);
  }
  return true;
}
