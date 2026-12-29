import { callerHeaders } from "@/lib/backend";

// Same-origin copy of a manual's public PDF, so the reader on the verify page can fetch it from any host name of the
// site. It only relays what the system's public endpoint returns for a code and a language.
const BASE = (process.env.BACKEND_URL ?? "https://api.aiaetar.com").replace(/\/+$/, "");

export async function GET(request: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  if (!/^[A-Za-z0-9-]{4,32}$/.test(code)) return new Response("Not found", { status: 404 });
  const lang = new URL(request.url).searchParams.get("lang") === "ar" ? "ar" : "en";

  let upstream: Response;
  try {
    upstream = await fetch(`${BASE}/api/v1/public/documents/${code}/file?lang=${lang}`, { cache: "no-store", headers: await callerHeaders() });
  } catch {
    return new Response("The system is not reachable right now.", { status: 502 });
  }
  if (!upstream.ok || !upstream.body) return new Response("Not found", { status: upstream.status === 404 ? 404 : 502 });

  const headers = new Headers({ "Content-Type": "application/pdf", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", "X-Robots-Tag": "noindex" });
  const disposition = upstream.headers.get("content-disposition");
  if (disposition) headers.set("Content-Disposition", disposition);
  return new Response(upstream.body, { status: 200, headers });
}
