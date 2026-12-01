import "server-only";

import type { ServiceResult } from "./backend";
import type { TokenPair } from "./session";

// The backend ends the whole session when a refresh token is used twice (a stolen copy). Requests that arrive
// together with the same expired session would each try to refresh, so they share one attempt here, and a late
// request still carrying the old token gets the same new pair instead of a second refresh.
// simplification: per process. Running several admin instances needs a shared store (Redis) for this map.
const inFlight = new Map<string, { promise: Promise<TokenPair | null>; expires: number }>();
const REMEMBER_MS = 30_000;

export function refreshOnce(refreshToken: string, backend: string, forwarded: Headers): Promise<TokenPair | null> {
  const now = Date.now();
  for (const [key, entry] of inFlight) if (entry.expires < now) inFlight.delete(key);

  const existing = inFlight.get(refreshToken);
  if (existing) return existing.promise;

  const promise = (async () => {
    const headers = new Headers(forwarded);
    headers.set("Content-Type", "application/json");
    const response = await fetch(`${backend}/api/v1/auth/refresh`, { method: "POST", headers, body: JSON.stringify({ refreshToken }) });
    if (!response.ok) return null;
    const result = (await response.json()) as ServiceResult<TokenPair>;
    return result.data ?? null;
  })();
  inFlight.set(refreshToken, { promise, expires: now + REMEMBER_MS });
  return promise;
}
