"use client";

import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { addMonths } from "@/lib/calendar";
import { cairoToday, daysUntil, type PortalAssessment, type Validity } from "@/lib/portal";

import { Num, useDates, useFirst, vars } from "./kit";

// One tooltip for every mark that carries data-tip ("title|line|line"), on hover, tap and focus.
export function Tips() {
  const [tip, set] = useState<{ x: number; y: number; lines: string[] } | null>(null);
  useEffect(() => {
    const show = (e: Event) => {
      const el = (e.target as Element).closest?.("[data-tip]");
      if (!el) return set(null);
      const r = el.getBoundingClientRect();
      const x = r.width > 90 && "clientX" in e ? (e as PointerEvent).clientX : r.left + r.width / 2;
      set({ x: Math.max(96, Math.min(innerWidth - 96, x)), y: r.top, lines: el.getAttribute("data-tip")!.split("|") });
    };
    const hide = () => set(null);
    const events = ["pointermove", "pointerdown", "focusin"];
    for (const name of events) addEventListener(name, show);
    addEventListener("scroll", hide, true);
    return () => { for (const name of events) removeEventListener(name, show); removeEventListener("scroll", hide, true); };
  }, []);
  return tip ? <div className={`fp-tip${tip.y < 90 ? " fp-low" : ""}`} style={{ left: tip.x, top: tip.y }} aria-hidden>{tip.lines.map((x, i) => (i ? <span key={i}>{x}</span> : <b key={i}>{x}</b>))}</div> : null;
}

function useWidth() {
  const ref = useRef<HTMLDivElement>(null);
  const [w, set] = useState(0);
  useEffect(() => {
    const observer = new ResizeObserver(([e]) => set(e.contentRect.width));
    observer.observe(ref.current!);
    return () => observer.disconnect();
  }, []);
  return [ref, w] as const;
}

export const Legend = ({ items }: { items: [color: string, label: string][] }) => <ul className="fp-legend">{items.map(([c, l]) => <li key={l}><i style={{ background: c }} />{l}</li>)}</ul>;

// The decision dial: one tick for each item that applies to the facility, met first.
export function Dial({ assessment }: { assessment: PortalAssessment }) {
  const t = useTranslations("portal.dial");
  const first = useFirst("dial");
  const { score, percent } = assessment;
  const applicable = score.total - score.notApplicable;
  const missing = score.partial + score.unmet;
  const groups = [
    { key: "met", n: score.met, cls: "" },
    { key: "missing", n: missing - Math.min(missing, score.criticalOpen), cls: "fp-gap" },
    { key: "critical", n: Math.min(missing, score.criticalOpen), cls: "fp-crit" },
    { key: "unreviewed", n: score.unreviewed, cls: "fp-gap" },
  ].filter((g) => g.n > 0);
  const step = 360 / Math.max(1, applicable + groups.length * 1.5);
  const start = groups.map((_, i) => groups.slice(0, i).reduce((a, g) => a + g.n, 0));
  return (
    <div className={`fp-dial${first ? " fp-first" : ""}`}>
      <svg viewBox="0 0 240 240" role="img" aria-label={t("label", { met: score.met, total: applicable })}>
        <circle cx="120" cy="120" r="84" className="fp-track" />
        <circle cx="120" cy="120" r="84" className="fp-arc" pathLength={100} strokeDasharray={`${percent} 100`} transform="rotate(-90 120 120)" />
        {groups.map((g, i) => (
          <g key={g.key} data-tip={`${t(g.key)}|${t("items", { count: g.n })}`}>
            {Array.from({ length: g.n }, (_, j) => <line key={j} x1="120" y1={g.cls === "fp-crit" ? 0 : 7} x2="120" y2="25" className={g.cls} style={vars({ "--n": start[i] + j })} transform={`rotate(${((start[i] + j + i * 1.5) * step).toFixed(2)} 120 120)`} />)}
          </g>
        ))}
      </svg>
      <div className="fp-mid"><b><Num v={percent} id="pct" fmt={(x) => `${x}%`} /></b><span>{t("short", { met: score.met, total: applicable })}</span></div>
    </div>
  );
}

export type LinePoint = { date: string; value: number; tone: string; tip: string };
export function Line({ id, points }: { id: string; points: LinePoint[] }) {
  const [ref, w] = useWidth();
  const first = useFirst(id);
  const { month } = useDates();
  const rtl = useLocale() === "ar";
  const H = 250, L = 58, R = 26, B = 32, T = 26;
  // The scale starts under the lowest point, on a round ten, and always ends at 100%.
  const min = Math.max(0, Math.floor((Math.min(...points.map((p) => p.value)) - 10) / 10) * 10);
  const from = Date.parse(points[0].date), span = Date.parse(points[points.length - 1].date) - from;
  const X = (d: string) => { const x = L + (span ? (Date.parse(d) - from) / span : 0.5) * (w - L - R); return rtl ? w - x : x; };
  const Y = (v: number) => T + (1 - (v - min) / (100 - min)) * (H - T - B);
  const path = points.map((q, i) => `${i ? "L" : "M"}${X(q.date).toFixed(1)} ${Y(q.value).toFixed(1)}`).join("");
  return (
    <div ref={ref} className="fp-plot" style={{ height: H }}>
      {w > 0 ? (
        <svg width={w} height={H} className={first ? "fp-first" : ""} direction="ltr" role="group" aria-label={points.map((q) => q.tip.replaceAll("|", " ")).join("، ")}>
          <defs><linearGradient id={`${id}-g`} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="var(--c1)" stopOpacity=".32" /><stop offset="1" stopColor="var(--c1)" stopOpacity="0" /></linearGradient></defs>
          {[100, (100 + min) / 2, min].map((v) => <g key={v}><line x1={rtl ? R : L} x2={rtl ? w - L : w - R} y1={Y(v)} y2={Y(v)} className="fp-grid" /><text x={rtl ? w - 4 : 4} y={Y(v) + 4} textAnchor={rtl ? "end" : "start"}>{v}%</text></g>)}
          <path d={`${path}L${X(points[points.length - 1].date)} ${Y(min)}L${X(points[0].date)} ${Y(min)}Z`} fill={`url(#${id}-g)`} className="fp-under" />
          <path d={path} pathLength={1} className="fp-line" />
          {points.map((q, i) => (
            <g key={q.date + i} tabIndex={0} data-tip={q.tip} className="fp-pt" style={vars({ "--n": i })}>
              <rect x={X(q.date) - 22} y={T - 20} width="44" height={H - T} fill="transparent" />
              <line x1={X(q.date)} x2={X(q.date)} y1={Y(q.value)} y2={Y(min)} className="fp-hair" />
              <circle cx={X(q.date)} cy={Y(q.value)} r="6" className={`fp-${q.tone}`} />
              <text x={X(q.date)} y={Y(q.value) - 13} textAnchor="middle" className="fp-val">{q.value}%</text>
              <text x={X(q.date)} y={H - 8} textAnchor="middle">{month(q.date)}</text>
            </g>
          ))}
        </svg>
      ) : null}
    </div>
  );
}

type Bar = { value: number; color: string; tip: string };
// Columns by month; each column is a stack or a pair of bars.
export function Columns({ id, data, pair, fmt = String }: { id: string; data: { label: string; bars: Bar[] }[]; pair?: boolean; fmt?: (n: number) => string }) {
  const first = useFirst(id);
  const max = Math.max(1, ...data.map((d) => (pair ? Math.max(...d.bars.map((b) => b.value)) : d.bars.reduce((a, b) => a + b.value, 0))));
  return (
    <div className={`fp-cols${first ? " fp-first" : ""}`}>
      {data.map((d, i) => (
        <div key={i} style={vars({ "--n": i })}>
          <div className={pair ? "fp-pair" : "fp-stackd"}>
            {d.bars.map((b, j) => (b.value ? <span key={j} tabIndex={0} role="img" aria-label={b.tip.replaceAll("|", " ")} data-tip={b.tip} style={{ height: `${(b.value / max) * 100}%`, background: b.color }}><em>{fmt(b.value)}</em></span> : pair ? <span key={j} style={{ minHeight: 0 }} /> : null))}
          </div>
          <small>{d.label}</small>
        </div>
      ))}
    </div>
  );
}

export type HRow = { label: string; note: ReactNode; value: number; missing?: number; bad?: boolean; previous?: number | null; tip: string; on?: boolean; go?: () => void };
export function HBars({ id, rows }: { id: string; rows: HRow[] }) {
  const first = useFirst(id);
  return (
    <div className={`fp-hb${first ? " fp-first" : ""}`}>
      {rows.map((r, i) => {
        const body = (
          <>
            <span className="fp-l">{r.label}</span>
            <span className="fp-bar" data-tip={r.tip}>
              <i style={{ width: `${r.value}%`, background: r.bad ? "var(--bad)" : "var(--c2)" }} />
              {r.missing ? <i style={{ width: `${r.missing}%`, background: "var(--c1)" }} /> : null}
              {r.previous != null ? <u style={{ insetInlineStart: `${r.previous}%` }} /> : null}
            </span>
            <span className="fp-m">{r.note}</span>
          </>
        );
        return r.go
          ? <button type="button" key={r.label} aria-pressed={r.on} style={vars({ "--n": i })} onClick={r.go}>{body}</button>
          : <div key={r.label} style={vars({ "--n": i })}>{body}</div>;
      })}
    </div>
  );
}

// How long each document stays valid, from half a year back to a year and a half ahead.
export function Life({ id, items }: { id: string; items: Validity[] }) {
  const first = useFirst(id);
  const { date, month } = useDates();
  const today = cairoToday();
  const start = `${addMonths(today, -5).slice(0, 7)}-01`;
  const quarters = Array.from({ length: 6 }, (_, i) => addMonths(start, i * 3));
  const from = Date.parse(start), to = Date.parse(addMonths(start, 18));
  const at = (iso: string) => `${Math.max(0, Math.min(100, ((Date.parse(iso) - from) / (to - from)) * 100)).toFixed(2)}%`;
  return (
    <div className={`fp-tl${first ? " fp-first" : ""}`}>
      {items.map((x, i) => (
        <div className="fp-tr" key={x.title + x.number} style={vars({ "--n": i })}>
          <span>{x.title}</span>
          <div>
            {quarters.map((q) => <i key={q} className="fp-g" style={{ insetInlineStart: at(q) }} />)}
            <span className={`fp-b${daysUntil(x.until, today) <= 60 ? " fp-soon" : ""}`} tabIndex={0} data-tip={`${x.title}|${date(x.from)} – ${date(x.until)}`} style={{ insetInlineStart: at(x.from), width: `calc(${at(x.until)} - ${at(x.from)})` }} />
            <span className="fp-e" style={{ insetInlineStart: at(x.until) }}>{date(x.until)}</span>
            <i className="fp-now" style={{ insetInlineStart: at(today) }} />
          </div>
        </div>
      ))}
      <div className="fp-tr fp-ax"><span /><div>{quarters.map((q, i) => <span key={q} className="fp-x" style={{ insetInlineStart: at(q) }}>{month(q)}{i % 2 ? "" : ` ${q.slice(0, 4)}`}</span>)}</div></div>
    </div>
  );
}
