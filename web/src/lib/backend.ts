import { headers } from "next/headers";

// The public site reads from the AIAETAR system's API: the same store the admin writes to. It keeps no database of
// its own for anything the system owns, so a certificate issued in the dashboard verifies here the moment it is
// issued. Override the base with BACKEND_URL; the default is the public API.
const BASE = (process.env.BACKEND_URL ?? "https://api.aiaetar.com").replace(/\/+$/, "");

// Every endpoint answers with this envelope, whatever the status code.
type Envelope<T> = {
  success?: boolean;
  message?: string | null;
  errorCode?: string | null;
  data?: T | null;
  statusCode?: number;
  errors?: Record<string, string[]> | null;
};

// Success is the status code and the envelope's own flag, nothing else. Whether a payload came with it is the
// caller's business: the public contact endpoint answers a stored message with success and no data, and reading that
// as a failure told every visitor their message had not been sent while it sat in the system. A caller that needs a
// payload checks for it (verify and the magazine do); a caller that only needs "it happened" does not.
export type BackendResult<T> =
  | { ok: true; data: T | null }
  | { ok: false; status: number; code: string | null; message: string; errors?: Record<string, string[]> | null };

type Init = RequestInit & { next?: { revalidate?: number } };

async function call<T>(path: string, init: Init): Promise<BackendResult<T>> {
  let response: Response;
  try {
    // Every read is uncached unless the caller asks otherwise: the register behind these endpoints changes when the
    // institute changes it, not on a schedule. A page that can wait for a catalogue asks for its own revalidation.
    response = await fetch(`${BASE}${path}`, init.next?.revalidate ? init : { ...init, cache: "no-store" });
  } catch {
    return { ok: false, status: 0, code: "Unreachable", message: "The system is not reachable right now." };
  }

  let body: Envelope<T> | null = null;
  try {
    body = (await response.json()) as Envelope<T>;
  } catch {
    body = null;
  }

  if (!response.ok || !body || body.success === false) {
    return {
      ok: false,
      status: response.status,
      code: body?.errorCode ?? null,
      message: body?.message ?? "The system did not answer.",
      errors: body?.errors,
    };
  }

  return { ok: true, data: body.data ?? null };
}

// Extra headers let a server-side caller pass on who it is acting for. The system rate-limits per client IP and asks
// for a human check after repeated failures, so a request that arrives without them is counted against this
// container's single address, shared by every visitor.
// What this app's server routes tell the system about the visitor. This app calls the API from its own container, so
// without these every visitor would arrive as this container: one rate-limit bucket, one failure counter, one address
// in the audit trail. The system believes X-Client-IP only from inside its own network, which is where this comes from.
export async function callerHeaders(): Promise<Record<string, string>> {
  const incoming = await headers();
  const out: Record<string, string> = {};

  // The last entry of x-forwarded-for is the one our own proxy appended, so it is the visitor's real address; a
  // browser can put anything in front of it.
  const chain = incoming.get("x-forwarded-for")?.split(",").map((part) => part.trim()).filter(Boolean) ?? [];
  const visitor = chain.length > 0 ? chain[chain.length - 1] : incoming.get("x-real-ip")?.trim();
  if (visitor) out["x-client-ip"] = visitor;

  const agent = incoming.get("user-agent");
  if (agent) out["user-agent"] = agent;
  return out;
}

export const backend = {
  get: <T>(path: string, extraHeaders?: Record<string, string>, options?: { revalidateSeconds?: number }) =>
    call<T>(path, {
      method: "GET",
      headers: { Accept: "application/json", ...extraHeaders },
      ...(options?.revalidateSeconds ? { next: { revalidate: options.revalidateSeconds } } : {}),
    }),
  post: <T>(path: string, body: unknown, extraHeaders?: Record<string, string>) =>
    call<T>(path, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json", ...extraHeaders },
      body: JSON.stringify(body),
    }),
};
