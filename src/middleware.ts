import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { LOGIN_ONLY_PUBLIC_MODE, isPublicWebsitePath } from "@/lib/siteMode";

export function middleware(request: NextRequest) {
  if (!LOGIN_ONLY_PUBLIC_MODE) {
    return NextResponse.next();
  }

  const { pathname } = request.nextUrl;
  if (isPublicWebsitePath(pathname)) {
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
