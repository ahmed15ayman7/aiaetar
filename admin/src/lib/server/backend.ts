import "server-only";

import { cookies, headers } from "next/headers";

import { backendUrl, forwardedHeaders } from "./forward";
import { ACCESS_COOKIE } from "./session";
import { LOCALE_COOKIE, defaultLocale } from "@/i18n/config";
import { ENV_COOKIE, ENV_HEADER } from "@/lib/environment";

export type ServiceResult<T> = {
  success: boolean;
  message?: string | null;
  errorCode?: string | null;
  statusCode: number;
  data?: T | null;
  errors?: Record<string, string[]> | null;
};

type CookieReader = { get(name: string): { value: string } | undefined };

// The session's token, and the test environment when the user switched to it. Only with a session: the backend
// refuses test data to anonymous callers, and a public page must keep working whatever the cookie says.
export function addSession(headers: Headers, cookieStore: CookieReader) {
  const token = cookieStore.get(ACCESS_COOKIE)?.value;
  if (!token) return;
  headers.set("Authorization", `Bearer ${token}`);
  if (cookieStore.get(ENV_COOKIE)?.value === "test") headers.set(ENV_HEADER, "test");
}

// For server components: one backend call with the session's access token (proxy.ts has already refreshed it).
export async function backendGet<T>(path: string): Promise<ServiceResult<T>> {
  const [cookieStore, headerStore] = await Promise.all([cookies(), headers()]);
  const forwarded = forwardedHeaders(headerStore, cookieStore.get(LOCALE_COOKIE)?.value ?? defaultLocale);
  addSession(forwarded, cookieStore);

  const response = await fetch(`${backendUrl()}/api/v1/${path}`, { headers: forwarded, cache: "no-store" });
  return (await response.json().catch(() => ({ success: false, statusCode: response.status }))) as ServiceResult<T>;
}
