import "server-only";

export const backendUrl = () => process.env.BACKEND_URL ?? "http://localhost:5200";

// What the backend needs to know about the real caller: language for its messages, the browser for its
// new-device alert and session list, and the client IP for rate limits and the audit trail.
export function forwardedHeaders(source: Headers, locale: string): Headers {
  const out = new Headers({ "Accept-Language": locale });
  for (const name of ["user-agent", "x-forwarded-for", "x-real-ip"]) {
    const value = source.get(name);
    if (value) out.set(name, value);
  }
  return out;
}

// Unsafe requests must come from this app's own pages. With SameSite=Lax cookies this is a second lock, so another
// site can't make a signed-in browser act through the BFF.
export function sameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  return origin === null || origin === new URL(request.url).origin;
}
