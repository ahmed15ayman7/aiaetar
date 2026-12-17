import { headers } from "next/headers";

import { backend } from "@/lib/backend";

// The public contact form. The message itself is stored and read by the system (the API), not by this site: the site
// owns no copy of it. This route stays because the form posts here, and because it can refuse junk before it costs
// the API a request.
const MAX_BODY = 16_000;

// The system counts its rate limit and its failure window per client address, and this app calls it from its own
// server, so the visitor's address has to be carried across by hand.
async function callerHeaders(): Promise<Record<string, string>> {
  const incoming = await headers();
  const out: Record<string, string> = {};
  for (const name of ["x-forwarded-for", "x-real-ip", "user-agent"]) {
    const value = incoming.get(name);
    if (value) out[name] = value;
  }
  return out;
}

export async function POST(request: Request) {
  const raw = await request.text().catch(() => "");
  if (raw.length > MAX_BODY) return Response.json({ error: "Request too large" }, { status: 413 });

  let body: unknown;
  try {
    body = JSON.parse(raw);
    if (typeof body !== "object" || body === null || Array.isArray(body)) throw new Error("shape");
  } catch {
    return Response.json({ error: "Invalid request body" }, { status: 400 });
  }

  // The system answers a filled hidden field exactly as it answers a real message, so a bot learns nothing.
  const result = await backend.post<null>("/api/v1/public/contact", body, await callerHeaders());

  if (result.ok) return Response.json({ ok: true }, { status: 201 });
  // Its rules are the form's rules: a refused field is the visitor's mistake, not a broken server.
  if (result.status === 400 || result.status === 422)
    return Response.json({ error: result.message || "Check the fields and try again" }, { status: 422 });
  if (result.status === 429)
    return Response.json({ error: "Too many requests" }, { status: 429, headers: { "Retry-After": "600" } });
  return Response.json({ error: "The message could not be sent" }, { status: 502 });
}
