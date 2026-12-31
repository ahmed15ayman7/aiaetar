// Same-origin copy of the system's public certificate PDF, so the page can fetch it from aiaetar.com or www.aiaetar.com
// alike without a cross-origin permission. It only relays what the system's public endpoint returns for a code.
const BASE = (process.env.BACKEND_URL ?? "https://api.aiaetar.com").replace(/\/+$/, "");

export async function GET(request: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  if (!/^[A-Za-z0-9-]{4,32}$/.test(code)) return new Response("Not found", { status: 404 });

  let upstream: Response;
  try {
    upstream = await fetch(`${BASE}/api/v1/public/verify/${encodeURIComponent(code)}/pdf${new URL(request.url).searchParams.get("lang") === "en" ? "?lang=en" : ""}`, { cache: "no-store" });
  } catch {
    return new Response("The system is not reachable right now.", { status: 502 });
  }
  if (!upstream.ok || !upstream.body) return new Response("Not found", { status: upstream.status === 404 ? 404 : 502 });

  const headers = new Headers({ "Content-Type": "application/pdf", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" });
  const disposition = upstream.headers.get("content-disposition");
  if (disposition) headers.set("Content-Disposition", disposition);
  return new Response(upstream.body, { status: 200, headers });
}
