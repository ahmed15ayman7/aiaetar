import { cookies } from "next/headers";
import type { NextRequest } from "next/server";

import { LOCALE_COOKIE, defaultLocale } from "@/i18n/config";
import type { ServiceResult } from "@/lib/server/backend";
import { backendUrl, forwardedHeaders, sameOrigin } from "@/lib/server/forward";
import { ACCESS_COOKIE, REFRESH_COOKIE, cookieOptions, sessionCookies, type TokenPair } from "@/lib/server/session";

// The backend calls that start, upgrade or end a session. The BFF keeps their tokens in HttpOnly cookies and
// strips them from what the page receives.
const ACTIONS: Record<string, string> = {
  login: "auth/login",
  "login/2fa": "auth/login/2fa",
  "login/passkey": "auth/login/passkey",
  "2fa/enable": "auth/2fa/enable",
  logout: "auth/logout",
};

type WithTokens = { tokens?: TokenPair | null };

export async function POST(request: NextRequest, { params }: { params: Promise<{ action: string[] }> }) {
  const action = (await params).action.join("/");
  const target = ACTIONS[action];
  if (!target || !sameOrigin(request)) return Response.json({ success: false, statusCode: 404 }, { status: 404 });

  const cookieStore = await cookies();
  const headers = forwardedHeaders(request.headers, cookieStore.get(LOCALE_COOKIE)?.value ?? defaultLocale);
  headers.set("Content-Type", "application/json");
  const access = cookieStore.get(ACCESS_COOKIE)?.value;
  if (access) headers.set("Authorization", `Bearer ${access}`);

  const body = action === "logout" ? JSON.stringify({ refreshToken: cookieStore.get(REFRESH_COOKIE)?.value ?? "" }) : await request.text();
  const upstream = await fetch(`${backendUrl()}/api/v1/${target}`, { method: "POST", headers, body, cache: "no-store" });
  const result = (await upstream.json().catch(() => ({ success: false, statusCode: upstream.status }))) as ServiceResult<WithTokens>;

  if (action === "logout") {
    for (const name of [ACCESS_COOKIE, REFRESH_COOKIE]) cookieStore.delete(name);
  } else if (result.data?.tokens) {
    for (const c of sessionCookies(result.data.tokens)) cookieStore.set(c.name, c.value, cookieOptions(c.expires));
    delete result.data.tokens;
  }

  return Response.json(result, { status: upstream.status });
}

