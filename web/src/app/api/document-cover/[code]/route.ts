import { coverImage } from "@/lib/cover-image";
import { relayPdf } from "@/lib/relay-pdf";
import { verifyDocument } from "@/lib/verify";

// The cover of a document's file, for the preview a chat app shows when its verification link is shared.

// Drawing one reads the whole PDF, so the last few are kept; the promise is kept, so ten people opening a new link
// together draw it once. An approved file does not change, and a new issue has a new date.
const drawn = new Map<string, Promise<Buffer>>();
const KEPT = 50;

export async function GET(_request: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  if (!/^[A-Za-z0-9-]{4,32}$/.test(code)) return new Response("Not found", { status: 404 });
  // Asked every time, so a withdrawn document stops showing its cover.
  const doc = await verifyDocument(code);
  if (typeof doc === "string" || (!doc.hasFile && !doc.hasFileAr)) return new Response("Not found", { status: doc === "Unavailable" ? 502 : 404 });

  const key = `${code}|${doc.issuedAt}`;
  let image = drawn.get(key);
  if (!image) {
    image = (async () => {
      const file = await relayPdf(`/api/v1/public/documents/${code}/file?lang=${doc.hasFileAr ? "ar" : "en"}`);
      if (!file.ok) throw new Error(`The file answered ${file.status}`);
      return coverImage(new Uint8Array(await file.arrayBuffer()));
    })();
    drawn.set(key, image);
    if (drawn.size > KEPT) drawn.delete(drawn.keys().next().value!);
  }
  try {
    return new Response(new Uint8Array(await image), { headers: { "Content-Type": "image/jpeg", "Cache-Control": "public, max-age=3600", "X-Content-Type-Options": "nosniff" } });
  } catch (error) {
    drawn.delete(key);
    console.error("The cover of document %s was not drawn", code, error);
    return new Response("Not available", { status: 502 });
  }
}
