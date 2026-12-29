import { NextResponse, type NextRequest } from "next/server";

import { LOCALE_COOKIE, defaultLocale } from "@/i18n/config";
import { backendUrl, forwardedHeaders } from "@/lib/server/forward";
import { refreshOnce } from "@/lib/server/refresh";
import { ACCESS_COOKIE, REFRESH_COOKIE, accessTokenStale, cookieOptions, sessionCookies } from "@/lib/server/session";

// Pages reachable without a session: signing in, and the pages emails link to.
const PUBLIC_PAGES = ["/login", "/forgot-password", "/reset-password", "/set-password", "/not-me", "/portal/login"];

// Keeps the session alive (refreshes the access token before it expires) and sends anyone without one to sign in.
async function session(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const isApi = pathname.startsWith("/api/");
  const isPublic = PUBLIC_PAGES.some((p) => pathname === p || pathname.startsWith(`${p}/`));

  const access = request.cookies.get(ACCESS_COOKIE)?.value;
  const refresh = request.cookies.get(REFRESH_COOKIE)?.value;
  if (!accessTokenStale(access) || pathname.startsWith("/api/session/")) return NextResponse.next({ request: { headers: request.headers } });

  if (refresh) {
    const locale = request.cookies.get(LOCALE_COOKIE)?.value ?? defaultLocale;
    const tokens = await refreshOnce(refresh, backendUrl(), forwardedHeaders(request.headers, locale));
    if (tokens) {
      // The page or API call handling this request must see the new token too, not only the browser.
      const cookies = sessionCookies(tokens);
      request.cookies.set(ACCESS_COOKIE, tokens.accessToken);
      request.cookies.set(REFRESH_COOKIE, tokens.refreshToken);
      const response = NextResponse.next({ request: { headers: request.headers } });
      for (const c of cookies) response.cookies.set(c.name, c.value, cookieOptions(c.expires));
      return response;
    }
  }

  if (isPublic || isApi) {
    // A dead session: forget it. API calls carry on and let the backend answer 401 (or serve a public endpoint).
    const response = NextResponse.next({ request: { headers: request.headers } });
    if (refresh) for (const name of [ACCESS_COOKIE, REFRESH_COOKIE]) response.cookies.delete(name);
    return response;
  }

  const login = new URL(/^\/portal(\/|$)/.test(pathname) ? "/portal/login" : "/login", request.url);
  if (pathname !== "/") login.searchParams.set("next", `${pathname}${search}`);
  const response = NextResponse.redirect(login);
  for (const name of [ACCESS_COOKIE, REFRESH_COOKIE]) response.cookies.delete(name);
  return response;
}

// A fresh nonce per request: only scripts Next itself renders (carrying it) may run, so an injected <script> or an
// inline handler is blocked even if markup slips past the sanitiser. 'unsafe-eval' is needed in development only.
export async function proxy(request: NextRequest) {
  const nonce = btoa(crypto.randomUUID());
  const dev = process.env.NODE_ENV !== "production";
  const csp = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    "connect-src 'self'",
    "frame-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");
  request.headers.set("x-nonce", nonce);
  request.headers.set("content-security-policy", csp);
  const response = await session(request);
  // The backend's answers are JSON and files, not pages. A certificate's PDF is previewed in an iframe on the admin's
  // own pages, and Chrome's PDF viewer inherits the file's CSP and stops under object-src (or default-src) 'none'. So a
  // file may be framed by the admin itself and may run no script (a QR comes as SVG), and nothing more is said.
  const file = request.nextUrl.pathname.startsWith("/api/backend/");
  response.headers.set("content-security-policy", file ? "script-src 'none'; frame-ancestors 'self'" : csp);
  return response;
}

export const config = {
  matcher: ["/((?!_next/|favicon.ico|icon.png|apple-icon.png|seal.png|img/).*)"],
};
