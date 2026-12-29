"use client";

import { ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import type { PDFDocumentProxy } from "pdfjs-dist";
import { useEffect, useRef, useState } from "react";

import { facing } from "@/lib/preview";

type Book = { pdf: PDFDocumentProxy; ratio: number; rtl: boolean };

// Scanned pages are often JBIG2 or JPEG 2000, which PDF.js decodes with these; without them the page stays white.
const decoders: Record<string, URL> = {
  "jbig2.wasm": new URL("pdfjs-dist/wasm/jbig2.wasm", import.meta.url),
  "openjpeg.wasm": new URL("pdfjs-dist/wasm/openjpeg.wasm", import.meta.url),
};
class Decoders {
  async fetch({ filename }: { filename: string }) {
    if (!decoders[filename]) throw new Error(`No ${filename}`);
    return new Uint8Array(await (await fetch(decoders[filename])).arrayBuffer());
  }
}

// A book turns the way its own text runs; a scan has no text, so it follows the interface.
async function runsRightToLeft(pdf: PDFDocumentProxy, fallback: boolean) {
  let text = "";
  for (let n = 1; n <= Math.min(pdf.numPages, 5); n++)
    text += (await (await pdf.getPage(n)).getTextContent()).items.map((i) => ("str" in i ? i.str : "")).join("");
  const arabic = text.match(/[\u0600-\u06ff\ufb50-\ufdff\ufe70-\ufeff]/g)?.length ?? 0;
  const latin = text.match(/[a-z]/gi)?.length ?? 0;
  // The institute's Arabic documents carry English beside the Arabic, so a third is enough.
  return arabic + latin === 0 ? fallback : arabic * 2 >= latin;
}

// A PDF as a book whose leaves turn, drawn in the browser: two pages facing on a wide screen, one on a narrow one.
export function Flipbook({ file, zoomed, onFail }: { file: Blob; zoomed: boolean; onFail: () => void }) {
  const t = useTranslations("viewer");
  const arabic = useLocale() === "ar";
  const stage = useRef<HTMLDivElement>(null);
  const swipe = useRef<number | null>(null);
  const [book, setBook] = useState<Book | null>(null);
  const [at, setAt] = useState(1); // the page being read; it survives a change of size
  const [size, setSize] = useState({ width: 0, height: 0 });
  const fail = useRef(onFail);
  useEffect(() => { fail.current = onFail; });

  useEffect(() => {
    let stopped = false;
    let close: (() => unknown) | undefined;
    (async () => {
      // The legacy build carries the polyfills that phones a few years old need.
      const [{ getDocument, GlobalWorkerOptions }, data] = await Promise.all([import("pdfjs-dist/legacy/build/pdf.mjs"), file.arrayBuffer()]);
      if (stopped) return;
      GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/legacy/build/pdf.worker.min.mjs", import.meta.url).toString();
      const task = getDocument({ data, BinaryDataFactory: Decoders });
      close = () => task.destroy();
      const pdf = await task.promise;
      const { width, height } = (await pdf.getPage(1)).getViewport({ scale: 1 });
      const rtl = await runsRightToLeft(pdf, arabic);
      if (!stopped) setBook({ pdf, ratio: width / height, rtl });
    })().catch(() => {
      if (!stopped) fail.current();
    });
    return () => {
      stopped = true;
      close?.();
    };
  }, [file, arabic]);

  useEffect(() => {
    // The box around the scrolling one: its size does not change when scroll bars appear.
    const observer = new ResizeObserver(([entry]) => setSize({ width: entry.contentRect.width, height: entry.contentRect.height }));
    observer.observe(stage.current!);
    return () => observer.disconnect();
  }, []);

  const pages = book?.pdf.numPages ?? 0;
  const ratio = book?.ratio ?? 0.7;
  const rtl = book?.rtl ?? arabic;
  const double = pages > 1 && ratio < 1 && size.width >= 640;
  const pageWidth = Math.floor(Math.min(size.width / (double ? 2 : 1), size.height * ratio) * (zoomed ? 2 : 1));
  const pageHeight = Math.floor(pageWidth / ratio);
  const leaves = double ? Math.floor(pages / 2) + 1 : pages;
  const turned = double ? Math.floor(at / 2) : at - 1;
  const shown = facing(turned, double, pages);

  const turn = (step: 1 | -1) => {
    const next = turned + step;
    if (next >= 0 && next < leaves) setAt(facing(next, double, pages)[0]);
  };
  // Physical sides: the left side of an Arabic book is where it goes on.
  const toLeft = () => turn(rtl ? 1 : -1);
  const toRight = () => turn(rtl ? -1 : 1);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      if (e.key === "ArrowLeft") toLeft();
      else if (e.key === "ArrowRight") toRight();
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  // A closed book, front or back cover, sits in the middle rather than on its own half.
  const closed = !double ? 0 : turned === 0 ? -1 : shown.length === 1 ? 1 : 0;
  const shift = (closed * (rtl ? -1 : 1) * pageWidth) / 2;
  const first = turned === 0;
  const last = turned >= leaves - 1;

  const arrow = (label: string, go: () => void, disabled: boolean, Icon: typeof ChevronLeft) => (
    // Not `disabled`: a disabled button drops the keyboard focus at the last page.
    <button type="button" onClick={go} aria-disabled={disabled} aria-label={label} title={label} className="inline-flex size-11 items-center justify-center rounded-full text-on-navy transition hover:bg-navy-light aria-disabled:opacity-30">
      <Icon className="size-5" aria-hidden />
    </button>
  );

  return (
    <>
      <div ref={stage} className="relative min-h-0 flex-1">
        <div
          dir="ltr"
          className={`absolute inset-0 flex cursor-pointer ${zoomed ? "overflow-auto" : "overflow-hidden"}`}
          onClick={(e) => {
            const box = e.currentTarget.getBoundingClientRect();
            if (e.clientX < box.left + box.width / 2) toLeft();
            else toRight();
          }}
          onTouchStart={(e) => { swipe.current = e.touches.length === 1 ? e.touches[0].clientX : null; }}
          onTouchEnd={(e) => {
            const moved = swipe.current === null ? 0 : e.changedTouches[0].clientX - swipe.current;
            swipe.current = null;
            // While the page is larger than the screen, a finger moves around it and does not turn it.
            if (zoomed || Math.abs(moved) < 40 || (window.visualViewport?.scale ?? 1) > 1.05) return;
            if (moved > 0) toLeft();
            else toRight();
          }}
        >
          {book && pageWidth > 0 ? (
            <div
              className="relative m-auto shrink-0 transition-transform duration-700 motion-reduce:transition-none"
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
                      className="absolute top-0 motion-reduce:!transition-none"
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
                      <Sheet pdf={book.pdf} page={front} width={pageWidth} height={pageHeight} label={t("page", { page: front })} />
                      <Sheet pdf={book.pdf} page={back <= pages ? back : 0} width={pageWidth} height={pageHeight} label={t("page", { page: back })} back />
                    </div>
                  );
                })}
            </div>
          ) : (
            <p role="status" dir="auto" className="m-auto flex items-center gap-2"><Loader2 className="size-5 animate-spin" aria-hidden />{t("loading")}</p>
          )}
        </div>
      </div>
      {pages > 1 ? (
        <div dir="ltr" className="flex items-center justify-center gap-3 px-4 py-2" style={{ paddingBottom: "max(0.5rem, env(safe-area-inset-bottom))" }}>
          {arrow(t(rtl ? "next" : "previous"), toLeft, rtl ? last : first, ChevronLeft)}
          <span aria-live="polite" className="min-w-20 text-center font-mono text-sm">{shown.join("–")} / {pages}</span>
          {arrow(t(rtl ? "previous" : "next"), toRight, rtl ? first : last, ChevronRight)}
        </div>
      ) : null}
    </>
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
