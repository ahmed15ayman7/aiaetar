import { callerHeaders } from "./backend";

const BASE = (process.env.BACKEND_URL ?? "https://api.aiaetar.com").replace(/\/+$/, "");

// Same-origin copy of one of the system's public PDFs, so the reader can fetch it from any host name of the site. It
// only relays what the system's public endpoint returns.
export async function relayPdf(path: string) {
  let upstream: Response;
  try {
    upstream = await fetch(`${BASE}${path}`, { cache: "no-store", headers: await callerHeaders() });
  } catch {
    return new Response("The system is not reachable right now.", { status: 502 });
  }
  if (!upstream.ok || !upstream.body) return new Response("Not found", { status: upstream.status === 404 ? 404 : 502 });

  const headers = new Headers({ "Content-Type": "application/pdf", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", "X-Robots-Tag": "noindex" });
  const disposition = upstream.headers.get("content-disposition");
  if (disposition) headers.set("Content-Disposition", disposition);
  return new Response(upstream.body, { status: 200, headers });
}
