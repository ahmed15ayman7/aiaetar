"use client";

import { Expand, Minus, Plus, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

// The certificate itself, under the verified data: a small picture that opens edge to edge over the page. Inside the
// full-screen view: pinch (two fingers), double-tap, the mouse wheel or the + / - buttons zoom, and one finger or the
// mouse drags the zoomed picture. Esc or the close button leaves. The picture is the system's own preview of this
// certificate (watermarked on purpose: it proves the record, it is not the certificate to hand on).
const MAX = 6;
type Point = { x: number; y: number };

export function CertificatePreview({ src, alt, children }: { src: string; alt: string; children?: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const opener = useRef<HTMLButtonElement>(null);

  return (
    <>
      <div className="border-t border-white/10 bg-black/20 px-4 py-5 sm:px-6">
        <button
          ref={opener}
          type="button"
          onClick={() => setOpen(true)}
          aria-label="View the certificate full screen | عرض الشهادة بالشاشة الكاملة"
          className="group relative mx-auto block w-full max-w-2xl overflow-hidden rounded-lg border border-white/15 bg-white shadow-xl"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src} alt={alt} loading="lazy" decoding="async" className="block h-auto w-full" />
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3 border-t border-white/10 px-6 py-4">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-2 rounded-xl border border-[#c4854a]/50 px-4 py-2 text-sm font-semibold text-[#ebd190] transition hover:bg-white/5"
        >
          <Expand className="size-4" aria-hidden />
          Full screen | عرض كامل
        </button>
        {children}
      </div>

      {open ? (
        <Viewer
          src={src}
          alt={alt}
          onClose={() => {
            setOpen(false);
            opener.current?.focus();
          }}
        />
      ) : null}
    </>
  );
}

function Viewer({ src, alt, onClose }: { src: string; alt: string; onClose: () => void }) {
  const stage = useRef<HTMLDivElement>(null);
  const [view, setView] = useState({ scale: 1, x: 0, y: 0 });
  const pointers = useRef(new Map<number, Point>());
  const gesture = useRef<{ dist: number; scale: number; x: number; y: number; mid: Point } | null>(null);
  const lastTap = useRef(0);
  const moved = useRef(false);

  // Keep the picture over the stage: when it is smaller than the stage it stays centred, otherwise it cannot leave a gap.
  const clamp = useCallback((v: { scale: number; x: number; y: number }) => {
    const box = stage.current?.getBoundingClientRect();
    if (!box) return v;
    const scale = Math.min(MAX, Math.max(1, v.scale));
    const limitX = (box.width * (scale - 1)) / 2;
    const limitY = (box.height * (scale - 1)) / 2;
    return { scale, x: Math.min(limitX, Math.max(-limitX, v.x)), y: Math.min(limitY, Math.max(-limitY, v.y)) };
  }, []);

  // Zoom to a scale keeping the point under (cx, cy), measured from the stage centre, where it is.
  const zoomAt = useCallback(
    (next: number, cx: number, cy: number) =>
      setView((v) => {
        const scale = Math.min(MAX, Math.max(1, next));
        const ratio = scale / v.scale;
        return clamp({ scale, x: cx - (cx - v.x) * ratio, y: cy - (cy - v.y) * ratio });
      }),
    [clamp],
  );

  const centre = (p: Point) => {
    const box = stage.current!.getBoundingClientRect();
    return { x: p.x - box.left - box.width / 2, y: p.y - box.top - box.height / 2 };
  };

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "+" || e.key === "=") zoomAt(view.scale * 1.5, 0, 0);
      if (e.key === "-") zoomAt(view.scale / 1.5, 0, 0);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose, zoomAt, view.scale]);

  // The wheel needs a non-passive listener to stop the page behind from scrolling.
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const c = centre({ x: e.clientX, y: e.clientY });
      setView((v) => {
        const scale = Math.min(MAX, Math.max(1, v.scale * Math.exp(-e.deltaY * 0.0015)));
        const ratio = scale / v.scale;
        return clamp({ scale, x: c.x - (c.x - v.x) * ratio, y: c.y - (c.y - v.y) * ratio });
      });
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [clamp]);

  const startGesture = (v: { scale: number; x: number; y: number }) => {
    const pts = [...pointers.current.values()];
    if (pts.length === 2) {
      const mid = centre({ x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 });
      gesture.current = { dist: Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y), scale: v.scale, x: v.x, y: v.y, mid };
    } else if (pts.length === 1) {
      gesture.current = { dist: 0, scale: v.scale, x: v.x, y: v.y, mid: pts[0] };
    } else {
      gesture.current = null;
    }
  };

  const onPointerDown = (e: React.PointerEvent) => {
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    moved.current = false;
    startGesture(view);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!pointers.current.has(e.pointerId) || !gesture.current) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const pts = [...pointers.current.values()];
    const g = gesture.current;
    if (pts.length >= 2 && g.dist > 0) {
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      const scale = Math.min(MAX, Math.max(1, g.scale * (dist / g.dist)));
      const ratio = scale / g.scale;
      const mid = centre({ x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 });
      moved.current = true;
      setView(clamp({ scale, x: mid.x - (g.mid.x - g.x) * ratio, y: mid.y - (g.mid.y - g.y) * ratio }));
    } else if (pts.length === 1) {
      const dx = e.clientX - g.mid.x;
      const dy = e.clientY - g.mid.y;
      if (Math.abs(dx) + Math.abs(dy) > 4) moved.current = true;
      setView((v) => (v.scale > 1 ? clamp({ scale: v.scale, x: g.x + dx, y: g.y + dy }) : v));
    }
  };

  const onPointerUp = (e: React.PointerEvent) => {
    const wasSingle = pointers.current.size === 1;
    pointers.current.delete(e.pointerId);
    if (pointers.current.size > 0) {
      startGesture(view);
      return;
    }
    gesture.current = null;
    if (wasSingle && !moved.current) {
      const now = Date.now();
      if (now - lastTap.current < 300) {
        const c = centre({ x: e.clientX, y: e.clientY });
        if (view.scale > 1.05) setView({ scale: 1, x: 0, y: 0 });
        else zoomAt(2.5, c.x, c.y);
        lastTap.current = 0;
      } else {
        lastTap.current = now;
      }
    }
  };

  return (
    <div role="dialog" aria-modal="true" aria-label={alt} className="fixed inset-0 z-[100] flex flex-col bg-black/95">
      <div className="flex items-center justify-between gap-2 px-3 py-2 text-white" style={{ paddingTop: "max(0.5rem, env(safe-area-inset-top))" }}>
        <p className="min-w-0 truncate text-xs text-slate-300">Double-tap or pinch to zoom | انقر مرتين أو قرّب بإصبعين للتكبير</p>
        <div className="flex shrink-0 items-center gap-1">
          <ToolButton label="Zoom out | تصغير" onClick={() => zoomAt(view.scale / 1.5, 0, 0)} disabled={view.scale <= 1}>
            <Minus className="size-5" aria-hidden />
          </ToolButton>
          <ToolButton label="Zoom in | تكبير" onClick={() => zoomAt(view.scale * 1.5, 0, 0)} disabled={view.scale >= MAX}>
            <Plus className="size-5" aria-hidden />
          </ToolButton>
          <ToolButton label="Close | إغلاق" onClick={onClose} autoFocus>
            <X className="size-6" aria-hidden />
          </ToolButton>
        </div>
      </div>
      <div
        ref={stage}
        className="relative min-h-0 flex-1 touch-none select-none overflow-hidden"
        style={{ cursor: view.scale > 1 ? "grab" : "zoom-in" }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt={alt}
          draggable={false}
          className="absolute inset-0 m-auto max-h-full max-w-full rounded-sm bg-white"
          style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})`, transformOrigin: "center", willChange: "transform" }}
        />
      </div>
    </div>
  );
}

function ToolButton({ label, onClick, disabled, autoFocus, children }: { label: string; onClick: () => void; disabled?: boolean; autoFocus?: boolean; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      autoFocus={autoFocus}
      aria-label={label}
      title={label}
      onPointerDown={(e) => e.stopPropagation()}
      className="inline-flex size-11 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20 disabled:opacity-30"
    >
      {children}
    </button>
  );
}
