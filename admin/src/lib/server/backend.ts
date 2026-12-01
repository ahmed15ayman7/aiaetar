import "server-only";

import { cookies, headers } from "next/headers";

import { backendUrl, forwardedHeaders } from "./forward";
import { ACCESS_COOKIE } from "./session";
import { LOCALE_COOKIE, defaultLocale } from "@/i18n/config";

export type ServiceResult<T> = {
  success: boolean;
  message?: string | null;
  errorCode?: string | null;
  statusCode: number;
  data?: T | null;
  errors?: Record<string, string[]> | null;
};

// For server components: one backend call with the session's access token (proxy.ts has already refreshed it).
export async function backendGet<T>(path: string): Promise<ServiceResult<T>> {
  const [cookieStore, headerStore] = await Promise.all([cookies(), headers()]);
  const forwarded = forwardedHeaders(headerStore, cookieStore.get(LOCALE_COOKIE)?.value ?? defaultLocale);
  const token = cookieStore.get(ACCESS_COOKIE)?.value;
  if (token) forwarded.set("Authorization", `Bearer ${token}`);

  const response = await fetch(`${backendUrl()}/api/v1/${path}`, { headers: forwarded, cache: "no-store" });
  return (await response.json().catch(() => ({ success: false, statusCode: response.status }))) as ServiceResult<T>;
}
