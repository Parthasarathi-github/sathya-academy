import { NextResponse, type NextRequest } from "next/server";
import { defaultLocale, hasLocale, type Locale } from "@/lib/i18n";

const PORTAL_PREFIXES = ["/login", "/change-password", "/student", "/admin"];
// Must match SESSION_COOKIE in src/lib/auth.ts (not imported: that module is server-only).
const SESSION_COOKIE = "sa_session";

function preferredLocale(request: NextRequest): Locale {
  const accept = request.headers.get("accept-language") ?? "";
  return /(^|,)\s*ta\b/i.test(accept) ? "ta" : defaultLocale;
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const portal = PORTAL_PREFIXES.find((p) => pathname === p || pathname.startsWith(`${p}/`));
  if (portal) {
    // Quick check only; every portal page and action verifies the session against the database.
    if (portal !== "/login" && !request.cookies.has(SESSION_COOKIE)) {
      return NextResponse.redirect(new URL("/login", request.url));
    }
    return;
  }

  const first = pathname.split("/")[1] ?? "";
  if (hasLocale(first)) return;

  const url = request.nextUrl.clone();
  url.pathname = `/${preferredLocale(request)}${pathname === "/" ? "" : pathname}`;
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/((?!_next|api|sitemap.xml|robots.txt|favicon.ico|.*\\..*).*)"],
};
