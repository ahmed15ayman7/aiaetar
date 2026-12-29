"use client";

import { Download, Loader2, X, ZoomIn, ZoomOut } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";

import { Flipbook } from "@/components/flipbook";
import { fileName, previewable } from "@/lib/preview";

type Opened = { href: string; name: string };
type Loaded = { kind: "pdf" | "image"; blob: Blob; url: string; name: string };

// One viewer for the whole admin, in the root layout: a plain click on a link to a file or a printed PDF opens it over
// the page, edge to edge. The links stay ordinary links, so a middle click or a missing script still opens the file.
export function FileViewer() {
  const [opened, setOpened] = useState<Opened | null>(null);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      const link = (e.target as Element).closest?.("a");
      if (!link || link.hasAttribute("download") || link.origin !== location.origin || !previewable(link.pathname)) return;
      e.preventDefault();
      setOpened({ href: link.href, name: link.textContent?.trim() ?? "" });
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  return opened ? <Viewer key={opened.href} {...opened} onClose={() => setOpened(null)} /> : null;
}

function Viewer({ href, name, onClose }: Opened & { onClose: () => void }) {
  const t = useTranslations("viewer");
  const dialog = useRef<HTMLDialogElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const [file, setFile] = useState<Loaded | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [zoomed, setZoomed] = useState(false);
  const close = useRef(onClose);
  useEffect(() => { close.current = onClose; });

  // The whole screen where the browser allows it (an iPhone does not); leaving it closes the viewer.
  useEffect(() => {
    const element = dialog.current!;
    element.showModal();
    root.current!.requestFullscreen?.().catch(() => {});
    const onChange = () => { if (!document.fullscreenElement) close.current(); };
    document.addEventListener("fullscreenchange", onChange);
    return () => {
      document.removeEventListener("fullscreenchange", onChange);
      if (document.fullscreenElement) void document.exitFullscreen();
      element.close();
    };
  }, []);

  useEffect(() => {
    const abort = new AbortController();
    let url = "";
    (async () => {
      const response = await fetch(href, { signal: abort.signal });
      if (!response.ok) {
        const reason = await response.json().catch(() => null);
        if (!abort.signal.aborted) setFailure(reason?.message || t("failed"));
        return;
      }
      const blob = await response.blob();
      if (abort.signal.aborted) return;
      url = URL.createObjectURL(blob);
      const loaded = { blob, url, name: fileName(response.headers.get("content-disposition")) ?? name };
      if (blob.type.startsWith("application/pdf")) setFile({ ...loaded, kind: "pdf" });
      else if (/^image\/(png|jpeg|webp)/.test(blob.type)) setFile({ ...loaded, kind: "image" });
      else {
        // A Word file has no preview: hand it over as before.
        const link = Object.assign(document.createElement("a"), { href: url, download: loaded.name });
        link.click();
        close.current();
      }
    })().catch(() => {
      if (!abort.signal.aborted) setFailure(t("failed"));
    });
    return () => {
      abort.abort();
      // Late enough for a download that has just started to read it.
      if (url) setTimeout(() => URL.revokeObjectURL(url), 60_000);
    };
  }, [href, name, t]);

  const button = "inline-flex size-11 shrink-0 items-center justify-center rounded-full text-on-navy transition hover:bg-navy-light";
  const title = file?.name ?? name;
  return (
    <dialog ref={dialog} onClose={onClose} aria-label={title || t("title")} className="fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none border-0 bg-midnight p-0">
      <div ref={root} className="flex h-full flex-col bg-midnight text-on-navy">
        <div className="flex items-center gap-2 px-3 py-2">
          <p className="min-w-0 flex-1 truncate text-sm font-semibold"><bdi>{title}</bdi></p>
          {file ? (
            <>
              <button type="button" className={button} onClick={() => setZoomed(!zoomed)} aria-pressed={zoomed} aria-label={t("zoom")} title={t("zoom")}>
                {zoomed ? <ZoomOut className="size-5" aria-hidden /> : <ZoomIn className="size-5" aria-hidden />}
              </button>
              <a className={button} href={file.url} download={file.name} aria-label={t("download")} title={t("download")}><Download className="size-5" aria-hidden /></a>
            </>
          ) : null}
          <button type="button" className={button} onClick={onClose} aria-label={t("close")} title={t("close")}><X className="size-5" aria-hidden /></button>
        </div>
        {failure ? (
          <p role="alert" className="grid flex-1 place-items-center p-6 text-center">{failure}</p>
        ) : !file ? (
          <p role="status" className="flex flex-1 items-center justify-center gap-2 p-6"><Loader2 className="size-5 animate-spin" aria-hidden />{t("loading")}</p>
        ) : file.kind === "pdf" ? (
          <Flipbook file={file.blob} zoomed={zoomed} onFail={() => setFailure(t("failed"))} />
        ) : (
          <div className="flex min-h-0 flex-1 overflow-auto p-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={file.url} alt={title} className={`m-auto ${zoomed ? "w-[200%] max-w-none" : "max-h-full max-w-full"}`} />
          </div>
        )}
      </div>
    </dialog>
  );
}
