import { NextResponse } from "next/server";

import { callerHeaders } from "@/lib/backend";

// The newsletter, wired to the system's own double opt-in: this only records the request, and nothing is sent to the
// address until the link in the confirmation email is opened. The site keeps no list of its own.
//
// The system's answer to a subscribe carries no data, only success, so the result is judged by the status code and the
// envelope's success flag rather than by a payload.
const BASE = (process.env.BACKEND_URL ?? "https://api.aiaetar.com").replace(/\/+$/, "");

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { email?: unknown } | null;
  const email = typeof body?.email === "string" ? body.email.trim() : "";
  if (!email) return NextResponse.json({ error: "EmailRequired" }, { status: 422 });

  let response: Response;
  try {
    response = await fetch(`${BASE}/api/v1/public/magazine/subscriptions`, {
      method: "POST",
      // The subscribe endpoint is rate limited per address, and this app calls it from its own container.
      headers: { "Content-Type": "application/json", Accept: "application/json", ...(await callerHeaders()) },
      body: JSON.stringify({ email }),
      cache: "no-store",
    });
  } catch {
    return NextResponse.json({ error: "Unreachable" }, { status: 502 });
  }

  const payload = (await response.json().catch(() => null)) as { success?: boolean; message?: string | null } | null;
  if (!response.ok || payload?.success === false) {
    // The system's own refusal (a rate limit, a bad address) is passed on with its status, never as a silent success.
    return NextResponse.json({ error: payload?.message ?? "Refused" }, { status: response.ok ? 400 : response.status });
  }
  return NextResponse.json({ ok: true });
}
