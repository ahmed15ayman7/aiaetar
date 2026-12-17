"use client";

import { Download, Loader2 } from "lucide-react";
import { useState } from "react";

// Some browsers (Safari on iPhone among them) show a PDF instead of saving it, whatever the server header says. So the
// button gets the file itself and hands it over: the share sheet where the device offers one for files (on iPhone it
// has "Save to Files"), a blob download everywhere else. If the file cannot be fetched at all it opens the direct URL, so
// the button is never a dead end. The file is fetched from this site's own route, which works from any host name of
// the site; the href stays the system's real URL for the printed link and for no-script use.
export function DownloadPdf({ url, code, filename }: { url: string; code: string; filename: string }) {
  const [busy, setBusy] = useState(false);

  async function save(e: React.MouseEvent<HTMLAnchorElement>) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    let file: File;
    try {
      const response = await fetch(`/api/verify-pdf/${encodeURIComponent(code)}`);
      if (!response.ok) throw new Error(String(response.status));
      const blob = await response.blob();
      if (blob.size === 0) throw new Error("empty");
      file = new File([blob], filename, { type: "application/pdf" });
    } catch {
      setBusy(false);
      window.location.assign(url);
      return;
    }

    try {
      if (typeof navigator.canShare === "function" && navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({ files: [file], title: filename });
          return;
        } catch (error) {
          if (error instanceof DOMException && error.name === "AbortError") return; // they closed the sheet
          // Sharing failed for another reason: fall through to the plain download.
        }
      }
      const href = URL.createObjectURL(file);
      const link = document.createElement("a");
      link.href = href;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(href), 60_000);
    } finally {
      setBusy(false);
    }
  }

  return (
    <a
      href={url}
      download={filename}
      onClick={save}
      aria-busy={busy}
      className="inline-flex items-center gap-2 rounded-xl border border-[#c4854a]/50 px-4 py-2 text-sm font-semibold text-[#ebd190] transition hover:bg-white/5"
    >
      {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Download className="size-4" aria-hidden />}
      {busy ? "Preparing the file… | جارٍ تجهيز الملف" : "Download PDF | تحميل الشهادة"}
    </a>
  );
}
