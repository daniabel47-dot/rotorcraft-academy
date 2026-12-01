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

/**
 * Server-side permission check for whether a Student or ATO user is allowed
 * to access the customer-facing Live Support Chat.
 *
 * Rules:
 * - Revoked / suspended accounts: denied.
 * - Explicitly enabled (`canUseLiveSupportChat === true`): allowed.
 * - Explicitly disabled (`canUseLiveSupportChat === false`): denied.
 * - Legacy/unspecified (`canUseLiveSupportChat === undefined`):
 *   - Users added by an ATO automatically do NOT have live chat support access (`false`).
 *   - Independent or Super Admin-added users default to `true`.
 */
export function canUserUseLiveSupportChat(
  user: UserProfile,
  allUsers: UserProfile[] = []
): boolean {
  if (!user) return false;
  if (user.status === "REVOKED" || user.status === "SUSPENDED") return false;
  if (user.role === "ADMIN") {
    return user.canAccessLiveChat !== true && user.canUseLiveSupportChat === true;
  }
  if (user.canUseLiveSupportChat === true) return true;
  if (user.canUseLiveSupportChat === false) return false;
  return !isUserCreatedByAto(user, allUsers);
}
