/**
 * Temporary sign-up mode switch.
 * When true, hide self-service registration controls and only offer login.
 * Public information pages remain accessible; checkout routes are redirected
 * to /login by middleware.
 */
export const LOGIN_ONLY_PUBLIC_MODE = true;

export const PUBLIC_WEBSITE_PREFIXES = [
  "/syllabus",
  "/ato-program",
  "/pricing",
  "/checkout",
  "/contact",
] as const;

const SIGNUP_ONLY_PREFIXES = ["/checkout"] as const;

export function isPublicWebsitePath(pathname: string): boolean {
  const normalized = pathname.length > 1 && pathname.endsWith("/")
    ? pathname.slice(0, -1)
    : pathname;

  if (normalized === "/") {
    return true;
  }

  return PUBLIC_WEBSITE_PREFIXES.some(
    (prefix) => normalized === prefix || normalized.startsWith(`${prefix}/`)
  );
}

/** Prevent direct access to registration/checkout routes while signup is disabled. */
export function isSignupOnlyPath(pathname: string): boolean {
  const normalized = pathname.length > 1 && pathname.endsWith("/")
    ? pathname.slice(0, -1)
    : pathname;

  return SIGNUP_ONLY_PREFIXES.some(
    (prefix) => normalized === prefix || normalized.startsWith(`${prefix}/`)
  );
}
