import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { match } from "@formatjs/intl-localematcher";

// supported locales in app
const locales = ["en", "ja"];
// default locale in app
const defaultLocale = "ja";

// Parse Accept-Language without negotiator (Node-only; breaks Vercel Edge middleware).
const parseAcceptLanguage = (header: string | null): string[] => {
  if (!header) return [];
  return header
    .split(",")
    .map((part) => part.split(";")[0]?.trim())
    .filter(Boolean) as string[];
};

const getLocale = (request: NextRequest): string => {
  const languages = parseAcceptLanguage(
    request.headers.get("accept-language")
  );
  return match(languages, locales, defaultLocale);
};

const shouldSkipLocale = (pathname: string): boolean => {
  if (
    pathname.startsWith("/api") ||
    pathname.startsWith("/goikenbako") ||
    pathname.startsWith("/chill") ||
    pathname.startsWith("/kawaii") ||
    pathname.startsWith("/lifeline") ||
    pathname.startsWith("/kageeshi") ||
    pathname.startsWith("/bokushu") ||
    pathname.startsWith("/films")
  ) {
    return true;
  }

  return (
    pathname.endsWith(".svg") ||
    pathname.endsWith(".ico") ||
    pathname.endsWith(".jpg") ||
    pathname.endsWith(".jpeg") ||
    pathname.endsWith(".png") ||
    pathname.endsWith(".gif") ||
    pathname.endsWith(".glb") ||
    pathname.endsWith(".webp") ||
    pathname.endsWith(".html") ||
    pathname.endsWith(".mp3") ||
    pathname.endsWith(".mp4")
  );
};

const gonePaths = new Set(["/deadline-runway.html"]);

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Removed public pages — do not let [lang] swallow the path.
  if (gonePaths.has(pathname)) {
    return new NextResponse("Not Found", { status: 404 });
  }

  // Skip locale redirect for assets, API, and path apps outside [lang].
  if (shouldSkipLocale(pathname)) {
    return NextResponse.next();
  }

  const pathnameHasLocale = locales.some(
    (locale) => pathname.startsWith(`/${locale}/`) || pathname === `/${locale}`
  );
  if (pathnameHasLocale) return;

  const locale = getLocale(request);
  request.nextUrl.pathname = `/${locale}${pathname}`;
  return NextResponse.redirect(request.nextUrl);
}

export const config = {
  matcher: ["/((?!_next).*)"],
};
