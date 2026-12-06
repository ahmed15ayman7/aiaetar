"use client";

import { Download, Loader2 } from "lucide-react";
import { useState } from "react";

// Some browsers (Safari on iPhone among them) show a PDF instead of saving it, whatever the server header says. So the
// button fetches the file and saves it through a blob link with the serial-based name. The href stays the real URL: it
// is what opens if scripting is off, and what the failure message offers.
type State = "idle" | "loading" | "failed";

export function DownloadPdf({ url, filename }: { url: string; filename: string }) {
  const [state, setState] = useState<State>("idle");

  async function save(e: React.MouseEvent<HTMLAnchorElement>) {
    e.preventDefault();
    if (state === "loading") return;
    setState("loading");
    try {
      const response = await fetch(url, { headers: { Accept: "application/pdf" } });
      if (!response.ok) throw new Error(String(response.status));
      const blob = await response.blob();
      if (blob.type !== "application/pdf" && blob.size === 0) throw new Error("empty");
      const href = URL.createObjectURL(new Blob([blob], { type: "application/pdf" }));
      const link = document.createElement("a");
      link.href = href;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(href), 60_000);
      setState("idle");
    } catch {
      setState("failed");
    }
  }

  return (
    <span className="inline-flex flex-col items-center gap-1">
      <a
        href={url}
        download={filename}
        onClick={save}
        aria-busy={state === "loading"}
        className="inline-flex items-center gap-2 rounded-xl border border-[#c4854a]/50 px-4 py-2 text-sm font-semibold text-[#ebd190] transition hover:bg-white/5"
      >
        {state === "loading" ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Download className="size-4" aria-hidden />}
        {state === "loading" ? "Preparing the file… | جارٍ تجهيز الملف" : "Download PDF | تحميل الشهادة"}
      </a>
      {state === "failed" ? (
        <span role="alert" className="max-w-xs text-center text-xs text-red-300">
          The download did not start. | لم يبدأ التحميل.{" "}
          <a href={url} className="underline">Open the file | افتح الملف</a>
        </span>
      ) : null}
    </span>
  );
}
