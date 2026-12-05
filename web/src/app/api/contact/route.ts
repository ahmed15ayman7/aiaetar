import { prisma } from "@/lib/prisma";

// The public contact form. It has no login, so it is limited: a size cap on the body and on every field, a limit per
// address, and a hidden field that real visitors never fill. The limit lives in this process's memory, which is
// enough to stop a script hammering one server; it resets on redeploy.
const LIMITS = { name: 120, email: 200, phone: 40, message: 4000 };
const MAX_BODY = 16_000;
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 5;
const hits = new Map<string, number[]>();

function limited(ip: string) {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= MAX_PER_WINDOW) {
    hits.set(ip, recent);
    return true;
  }
  recent.push(now);
  hits.set(ip, recent);
  // Keep the map from growing without bound.
  if (hits.size > 5000) for (const [key, times] of hits) if (times.every((t) => now - t >= WINDOW_MS)) hits.delete(key);
  return false;
}

export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (limited(ip)) return Response.json({ error: "Too many requests" }, { status: 429, headers: { "Retry-After": "600" } });

  const raw = await request.text().catch(() => "");
  if (raw.length > MAX_BODY) return Response.json({ error: "Request too large" }, { status: 413 });

  let body: Record<string, unknown>;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) throw new Error("shape");
    body = parsed as Record<string, unknown>;
  } catch {
    return Response.json({ error: "Invalid request body" }, { status: 400 });
  }

  // A bot fills every field. Answer as if it worked, and store nothing.
  if (typeof body.website === "string" && body.website.trim()) return Response.json({ ok: true }, { status: 201 });

  const text = (key: keyof typeof LIMITS) => (typeof body[key] === "string" ? (body[key] as string).trim() : "");
  const name = text("name");
  const email = text("email");
  const phone = text("phone");
  const message = text("message");

  if (!name || !email || !phone || !message) return Response.json({ error: "All fields are required" }, { status: 422 });
  for (const key of Object.keys(LIMITS) as (keyof typeof LIMITS)[]) {
    if (text(key).length > LIMITS[key]) return Response.json({ error: `${key} is too long` }, { status: 422 });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return Response.json({ error: "Invalid email address" }, { status: 422 });

  const record = await prisma.contactRequest.create({
    data: { name, email: email.toLowerCase(), phone, message },
  });

  return Response.json({ ok: true, id: record.id }, { status: 201 });
}
