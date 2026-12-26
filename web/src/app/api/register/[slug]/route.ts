import { backend, callerHeaders } from "@/lib/backend";

// A program's registration form. Stored and checked by the system, like the contact form.
const MAX_BODY = 64_000;

export async function POST(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const raw = await request.text().catch(() => "");
  if (raw.length > MAX_BODY) return Response.json({ error: "Request too large" }, { status: 413 });

  let body: unknown;
  try {
    body = JSON.parse(raw);
    if (typeof body !== "object" || body === null || Array.isArray(body)) throw new Error("shape");
  } catch {
    return Response.json({ error: "Invalid request body" }, { status: 400 });
  }

  const { slug } = await params;
  const result = await backend.post<null>(`/api/v1/public/registration/${encodeURIComponent(slug)}`, body, {
    ...(await callerHeaders()),
    "Accept-Language": request.headers.get("accept-language") ?? "ar",
  });
  if (result.ok) return Response.json({ ok: true }, { status: 201 });
  // What the visitor can act on is passed on in the system's words, with the fields it names; the rest is ours.
  if ([400, 404, 409, 422].includes(result.status))
    return Response.json({ error: result.message, errors: result.errors }, { status: result.status });
  if (result.status === 429)
    return Response.json({ error: "Too many requests" }, { status: 429, headers: { "Retry-After": "600" } });
  return Response.json({ error: "The registration could not be sent" }, { status: 502 });
}
