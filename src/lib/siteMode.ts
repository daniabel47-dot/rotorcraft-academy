/**
 * Temporary launch mode switch:
 * When true, all public marketing/website pages ("/", "/syllabus", "/ato-program",
 * "/pricing", "/checkout", "/contact") redirect temporarily (307) to "/login",
 * and all public Sign Up entry points are hidden.
 *
 * Flip to `false` to restore the full public website and self-service sign-up flow.
 */
export const LOGIN_ONLY_PUBLIC_MODE = true;

export const PUBLIC_WEBSITE_PREFIXES = [
  "/syllabus",
  "/ato-program",
  "/pricing",
  "/checkout",
  "/contact",
] as const;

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
