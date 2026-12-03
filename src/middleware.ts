import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { isSignupOnlyPath } from "@/lib/siteMode";

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Keep the public information website reachable. Only the checkout/registration
  // route is unavailable while self-service sign-up is disabled.
  if (isSignupOnlyPath(pathname)) {
    return NextResponse.redirect(new URL("/login", request.url), 307);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/",
    "/syllabus",
    "/syllabus/:path*",
    "/ato-program",
    "/ato-program/:path*",
    "/pricing",
    "/pricing/:path*",
    "/checkout",
    "/checkout/:path*",
    "/contact",
    "/contact/:path*",
  ],
};
