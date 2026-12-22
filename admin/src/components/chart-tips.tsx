"use client";

import { useState, type PointerEvent, type ReactNode } from "react";

// One hover label for every mark under it that carries data-tip, so the server-drawn charts need no script of their own.
export function ChartTips({ children }: { children: ReactNode }) {
  const [tip, setTip] = useState<{ text: string; x: number; y: number } | null>(null);
  const move = (e: PointerEvent) => {
    const text = (e.target as Element).closest<HTMLElement>("[data-tip]")?.dataset.tip;
    if (text) setTip({ text, x: Math.min(Math.max(e.clientX, 110), window.innerWidth - 110), y: Math.max(e.clientY, 90) });
    else if (tip) setTip(null);
  };
  return (
    <div className="stack" onPointerMove={move} onPointerDown={move} onPointerLeave={() => setTip(null)}>
      {children}
      {tip ? <div className="chart-tip" style={{ left: tip.x, top: tip.y }} aria-hidden>{tip.text}</div> : null}
    </div>
  );
}
