import { magazineIssue } from "@/lib/magazine";
import { relayPdf } from "@/lib/relay-pdf";

// A published issue's PDF, for the reader on the site.
export async function GET(_request: Request, { params }: { params: Promise<{ period: string }> }) {
  const { period } = await params;
  if (!/^\d{4}-\d{2}$/.test(period)) return new Response("Not found", { status: 404 });
  const issue = await magazineIssue(period);
  if (!issue.ok || !issue.data?.pdfUrl) return new Response("Not found", { status: 404 });
  return relayPdf(new URL(issue.data.pdfUrl).pathname);
}
