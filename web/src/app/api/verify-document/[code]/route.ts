import { relayPdf } from "@/lib/relay-pdf";

// A manual's public PDF by its verification code, in the asked language.
export async function GET(request: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  if (!/^[A-Za-z0-9-]{4,32}$/.test(code)) return new Response("Not found", { status: 404 });
  const lang = new URL(request.url).searchParams.get("lang") === "ar" ? "ar" : "en";
  return relayPdf(`/api/v1/public/documents/${code}/file?lang=${lang}`);
}
