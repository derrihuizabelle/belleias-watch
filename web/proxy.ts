import { NextResponse, type NextRequest } from "next/server";
import { LOCALE_COOKIE, hasLocale, matchLocale } from "@/lib/i18n";

// Only "/" runs through here: it sends the visitor to their language.
// The /en, /pt and /es pages themselves stay statically prerendered.
export function proxy(request: NextRequest) {
  const saved = request.cookies.get(LOCALE_COOKIE)?.value;
  const locale = saved && hasLocale(saved) ? saved : matchLocale(request.headers.get("accept-language"));
  // nextUrl keeps the basePath, so this lands on /belleias/<locale>.
  const target = request.nextUrl.clone();
  target.pathname = `/${locale}`;
  const response = NextResponse.redirect(target);
  // The target depends on the request, so shared caches must not reuse it.
  response.headers.set("Vary", "Accept-Language, Cookie");
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

export const config = { matcher: "/" };
