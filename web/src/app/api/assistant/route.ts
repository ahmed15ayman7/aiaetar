import { backend, callerHeaders } from "@/lib/backend";

// The site's assistant. The conversation is kept in the visitor's browser and sent whole each time; the system
// answers from the institute's published knowledge base and keeps nothing. Its limits (12 messages of 1,000
// characters, user and assistant turns only) are enforced there, so this only refuses what is plainly not a chat.
const MAX_BODY = 20_000;

export async function POST(request: Request) {
  const raw = await request.text().catch(() => "");
  if (raw.length > MAX_BODY) return Response.json({ error: "Request too large" }, { status: 413 });

  let messages: unknown;
  try {
    messages = (JSON.parse(raw) as { messages?: unknown }).messages;
  } catch {
    messages = null;
  }
  if (!Array.isArray(messages)) return Response.json({ error: "Invalid request" }, { status: 400 });

  const result = await backend.post<{ reply: string }>("/api/v1/public/assistant/chat", { messages }, await callerHeaders());
  if (!result.ok || !result.data?.reply)
    return Response.json({ error: result.ok ? null : result.message }, { status: result.ok ? 502 : result.status || 502 });
  return Response.json({ reply: result.data.reply });
}
