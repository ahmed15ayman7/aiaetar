"use client";

import { ChevronLeft, ChevronRight, Expand, Loader2, Minimize } from "lucide-react";
import type { PDFDocumentProxy } from "pdfjs-dist";
import { useCallback, useEffect, useRef, useState } from "react";

import { useLanguageStore } from "@/stores/useLanguageStore";

import { DownloadPdf } from "./download-pdf";

type Lang = "ar" | "en";
type Book = { url: string; pdf: PDFDocumentProxy; ratio: number };

const words = {
  en: {
    loading: "Opening the file…", failed: "The file could not be opened here. You can still download it.", only: "This file is available in Arabic only.",
    next: "Next page", previous: "Previous page", full: "Full screen", exit: "Exit full screen", download: "Download PDF", page: "Page", book: "Reader",
  },
  ar: {
    loading: "جارٍ فتح الملف…", failed: "تعذّر فتح الملف هنا، ويمكنك تحميله.", only: "هذا الملف متاح بالإنجليزية فقط.",
    next: "الصفحة التالية", previous: "الصفحة السابقة", full: "شاشة كاملة", exit: "إنهاء الشاشة الكاملة", download: "تحميل PDF", page: "صفحة", book: "القارئ",
  },
};

// The file of the interface's language, or the one there is.
export const fileLang = (locale: Lang, files: Lang[]): Lang => (files.includes(locale) ? locale : files[0]);

// The pages facing the reader after `turned` leaves: the cover alone, then two by two; one by one on a narrow screen.
export const facing = (turned: number, double: boolean, pages: number) =>
  (double ? [turned * 2, turned * 2 + 1] : [turned + 1]).filter((n) => n >= 1 && n <= pages);

// `source` is this site's own route to the file, which takes the language.
// A public PDF as a book whose leaves turn, right to left when the file is Arabic. The PDF is drawn in the browser.
export function Flipbook({ source, name, files }: { source: string; name: string; files: Lang[] }) {
  const locale = useLanguageStore((s) => s.locale);
  const t = words[locale];
  const lang = fileLang(locale, files);
  const rtl = lang === "ar";
  const url = `${source}?lang=${lang}`;

  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const swipe = useRef<number | null>(null);
  const [loaded, setLoaded] = useState<Book | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const [at, setAt] = useState(1); // the page being read; it survives a change of size or of language
  const [full, setFull] = useState(false);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const book = loaded?.url === url ? loaded : null;

  useEffect(() => {
    // The first render is always English; the visitor's stored language follows at once, and only its file is fetched.
    if (useLanguageStore.getState().locale !== locale) return;
    const abort = new AbortController();
    let close: (() => unknown) | undefined;
    (async () => {
      // The legacy build carries the polyfills that phones a few years old need.
      const [{ getDocument, GlobalWorkerOptions }, response] = await Promise.all([
        import("pdfjs-dist/legacy/build/pdf.mjs"),
        fetch(url, { signal: abort.signal }),
      ]);
      if (!response.ok) throw new Error(String(response.status));
      const data = await response.arrayBuffer();
      if (abort.signal.aborted) return;
      GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/legacy/build/pdf.worker.min.mjs", import.meta.url).toString();
      const task = getDocument({ data });
      close = () => task.destroy();
      const pdf = await task.promise;
      const { width, height } = (await pdf.getPage(1)).getViewport({ scale: 1 });
      if (!abort.signal.aborted) setLoaded({ url, pdf, ratio: width / height });
    })().catch(() => {
      if (!abort.signal.aborted) setFailed(url);
    });
    return () => {
      abort.abort();
      close?.();
    };
  }, [url, locale]);

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setSize({ width: entry.contentRect.width, height: entry.contentRect.height }));
    observer.observe(stage.current!);
    return () => observer.disconnect();
  }, []);

  // Full screen covers the page by itself, and asks the browser for the whole screen where it can (an iPhone cannot).
  const toggleFull = () => {
    if (full && document.fullscreenElement) void document.exitFullscreen();
    else if (!full) root.current?.requestFullscreen?.().catch(() => {});
    setFull(!full);
  };
  useEffect(() => {
    if (!full) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onChange = () => { if (!document.fullscreenElement) setFull(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setFull(false); };
    document.addEventListener("fullscreenchange", onChange);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener("fullscreenchange", onChange);
      window.removeEventListener("keydown", onKey);
    };
  }, [full]);

  const pages = book?.pdf.numPages ?? 0;
  const ratio = book?.ratio ?? 0.7;
  const double = ratio < 1 && size.width >= 640;
  const pageWidth = Math.floor(Math.min(size.width / (double ? 2 : 1), size.height * ratio));
  const pageHeight = Math.floor(pageWidth / ratio);
  const leaves = double ? Math.floor(pages / 2) + 1 : pages;
  const current = Math.min(at, Math.max(pages, 1));
  const turned = double ? Math.floor(current / 2) : current - 1;
  const shown = facing(turned, double, pages);

  const turn = useCallback(
    (step: 1 | -1) => {
      const next = turned + step;
      if (next >= 0 && next < leaves && pages > 0) setAt(facing(next, double, pages)[0]);
    },
    [turned, leaves, double, pages],
  );
  // Physical sides: the left side of an Arabic book is where it goes on.
  const toLeft = () => turn(rtl ? 1 : -1);
  const toRight = () => turn(rtl ? -1 : 1);

  // The arrow keys turn the book from anywhere on the page, except where they already mean something: a field being
  // typed in, or a browser shortcut (Alt and an arrow goes back).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      if ((e.target as Element).closest?.("input, textarea, select, [contenteditable]")) return;
      if (e.key === "ArrowLeft") toLeft();
      if (e.key === "ArrowRight") toRight();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  // A closed book, front or back cover, sits in the middle rather than on its own half.
  const closed = !double ? 0 : turned === 0 ? -1 : shown.length === 1 ? 1 : 0;
  const shift = (closed * (rtl ? -1 : 1) * pageWidth) / 2;

  const arrow = (label: string, go: () => void, disabled: boolean, Icon: typeof ChevronLeft) => (
    <button
      type="button"
      onClick={go}
      // Not `disabled`: a disabled button drops the keyboard focus at the last page.
      aria-disabled={disabled}
      aria-label={label}
      title={label}
      className="inline-flex size-11 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20 aria-disabled:opacity-30"
    >
      <Icon className="size-5" aria-hidden />
    </button>
  );
  const first = turned === 0;
  const last = turned >= leaves - 1;

  return (
    <div
      ref={root}
      role={full ? "dialog" : "region"}
      aria-modal={full || undefined}
      aria-label={t.book}
      className={full ? "fixed inset-0 z-[100] flex flex-col bg-[#071a36]" : "mt-6 flex flex-col overflow-hidden rounded-2xl border border-[#c4854a]/30 bg-black/20 shadow-2xl"}
    >
      {lang !== locale ? <p className="px-4 pt-3 text-center text-sm text-slate-300">{t.only}</p> : null}
      {/* A landscape file, such as a certificate, takes its own height: a phone would show it in the middle of an empty box. */}
      <div
        className={full ? "min-h-0 flex-1 p-2 sm:p-4" : ratio > 1 ? "max-h-[75vh] p-3 sm:p-6" : "h-[min(75vh,640px)] p-3 sm:p-6"}
        style={!full && ratio > 1 ? { aspectRatio: ratio } : undefined}
      >
        <div
          ref={stage}
          dir="ltr"
          className="relative flex h-full cursor-pointer items-center justify-center overflow-hidden"
          onClick={(e) => {
            const box = e.currentTarget.getBoundingClientRect();
            if (e.clientX < box.left + box.width / 2) toLeft();
            else toRight();
          }}
          onTouchStart={(e) => { swipe.current = e.touches.length === 1 ? e.touches[0].clientX : null; }}
          onTouchEnd={(e) => {
            const moved = swipe.current === null ? 0 : e.changedTouches[0].clientX - swipe.current;
            swipe.current = null;
            // While the page is pinched larger, a finger moves around it and does not turn it.
            if (Math.abs(moved) < 40 || (window.visualViewport?.scale ?? 1) > 1.05) return;
            if (moved > 0) toLeft();
            else toRight();
          }}
        >
          {book && pageWidth > 0 ? (
            <div
              className="relative shrink-0 transition-transform duration-700 motion-reduce:transition-none"
              style={{ width: pageWidth * (double ? 2 : 1), height: pageHeight, perspective: pageWidth * 4, transform: `translateX(${shift}px)` }}
            >
              {Array.from({ length: leaves }, (_, i) => i)
                .filter((i) => i >= turned - 2 && i <= turned + 1)
                .map((i) => {
                  const over = i < turned;
                  const front = double ? i * 2 + 1 : i + 1;
                  const back = double ? i * 2 + 2 : 0;
                  return (
                    <div
                      key={`${double}-${i}`}
                      aria-hidden={!shown.includes(front) && !shown.includes(back)}
                      className="absolute top-0 duration-700 motion-reduce:transition-none"
                      style={{
                        width: pageWidth,
                        height: pageHeight,
                        [rtl ? "right" : "left"]: double ? pageWidth : 0,
                        transformStyle: "preserve-3d",
                        transformOrigin: rtl ? "right" : "left",
                        transform: `rotateY(${over ? (rtl ? 180 : -180) : 0}deg)`,
                        zIndex: over ? i : leaves - i,
                        // The leaf changes piles half way through its turn.
                        transition: "transform 700ms ease-in-out, z-index 0s 350ms",
                      }}
                    >
                      <Sheet pdf={book.pdf} page={front} width={pageWidth} height={pageHeight} label={`${t.page} ${front}`} />
                      <Sheet pdf={book.pdf} page={back <= pages ? back : 0} width={pageWidth} height={pageHeight} label={`${t.page} ${back}`} back />
                    </div>
                  );
                })}
            </div>
          ) : (
            <p role="status" dir="auto" className="flex items-center gap-2 px-4 text-center text-sm text-slate-300">
              {failed === url ? t.failed : <><Loader2 className="size-5 animate-spin" aria-hidden /> {t.loading}</>}
            </p>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3 border-t border-white/10 px-4 py-3" style={full ? { paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" } : undefined}>
        {book ? (
          <div dir="ltr" className="flex items-center gap-3">
            {arrow(rtl ? t.next : t.previous, toLeft, rtl ? last : first, ChevronLeft)}
            <span aria-live="polite" className="min-w-20 text-center font-mono text-sm text-slate-300">{shown.join("–")} / {pages}</span>
            {arrow(rtl ? t.previous : t.next, toRight, rtl ? first : last, ChevronRight)}
          </div>
        ) : null}
        <button
          type="button"
          onClick={toggleFull}
          className="inline-flex items-center gap-2 rounded-xl border border-[#c4854a]/50 px-4 py-2 text-sm font-semibold text-[#ebd190] transition hover:bg-white/5"
        >
          {full ? <Minimize className="size-4" aria-hidden /> : <Expand className="size-4" aria-hidden />}
          {full ? t.exit : t.full}
        </button>
        <DownloadPdf key={url} url={url} source={url} filename={`AIAETAR-${name}-${lang}.pdf`} label={t.download} />
      </div>
    </div>
  );
}

// One side of a leaf. A page number of 0 is the blank side.
function Sheet({ pdf, page, width, height, label, back }: { pdf: PDFDocumentProxy; page: number; width: number; height: number; label: string; back?: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!page) return;
    let task: { cancel: () => void } | undefined;
    let stopped = false;
    (async () => {
      const source = await pdf.getPage(page);
      if (stopped || !canvas.current) return;
      const natural = source.getViewport({ scale: 1 });
      const fit = Math.min(width / natural.width, height / natural.height);
      // Twice the size at least, so a page pinched larger on a phone stays readable.
      const viewport = source.getViewport({ scale: fit * Math.max(2, Math.min(window.devicePixelRatio, 3)) });
      canvas.current.width = viewport.width;
      canvas.current.height = viewport.height;
      const render = source.render({ canvas: canvas.current, viewport });
      task = render;
      await render.promise;
    })().catch(() => {}); // cancelled by a change of size, or a page the file itself has broken: it stays white
    return () => {
      stopped = true;
      task?.cancel();
    };
  }, [pdf, page, width, height]);

  return (
    <div
      className="absolute inset-0 flex items-center justify-center overflow-hidden bg-white shadow-lg"
      style={{ backfaceVisibility: "hidden", WebkitBackfaceVisibility: "hidden", transform: back ? "rotateY(180deg)" : undefined }}
    >
      {page ? <canvas ref={canvas} role="img" aria-label={label} className="max-h-full max-w-full" /> : null}
    </div>
  );
}
