"use client";

import { Rows3 } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useId, useRef, useState, type PointerEvent } from "react";

// The prototype's home charts (docs/design/prototype app.js: smoothPath, Spark, TrendChart, Donut), ported as they are.

type Pt = [number, number];

// Monotone cubic through the points: no overshoot above a peak or below zero.
export function smoothPath(pts: Pt[]) {
  const n = pts.length;
  if (n < 2) return "";
  const dx: number[] = [], s: number[] = [], m: number[] = [];
  for (let i = 0; i < n - 1; i++) { dx[i] = pts[i + 1][0] - pts[i][0]; s[i] = (pts[i + 1][1] - pts[i][1]) / dx[i]; }
  m[0] = s[0]; m[n - 1] = s[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = s[i - 1] * s[i] <= 0 ? 0 : (s[i - 1] + s[i]) / 2;
  for (let i = 0; i < n - 1; i++) {
    if (s[i] === 0) { m[i] = m[i + 1] = 0; continue; }
    const a = m[i] / s[i], b = m[i + 1] / s[i];
    let t = a * a + b * b;
    if (t > 9) { t = 3 / Math.sqrt(t); m[i] = t * a * s[i]; m[i + 1] = t * b * s[i]; }
  }
  let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < n - 1; i++) {
    const h3 = dx[i] / 3;
    d += ` C${(pts[i][0] + h3).toFixed(1)} ${(pts[i][1] + m[i] * h3).toFixed(1)} ${(pts[i + 1][0] - h3).toFixed(1)} ${(pts[i + 1][1] - m[i + 1] * h3).toFixed(1)} ${pts[i + 1][0].toFixed(1)} ${pts[i + 1][1].toFixed(1)}`;
  }
  return d;
}

function useMonth() {
  const locale = useLocale();
  const f = new Intl.DateTimeFormat(locale === "ar" ? "ar-EG" : "en-GB", { month: "short", timeZone: "UTC" });
  return (i: number) => f.format(new Date(Date.UTC(2026, i % 12, 1)));
}

const num = (v: number) => v.toLocaleString("en-US");

// `data` ends at the current month (`last`, 0 = January).
export function Spark({ data, last }: { data: number[]; last: number }) {
  const uid = useId();
  const month = useMonth();
  const [hi, setHi] = useState<number | null>(null);
  const W = 200, H = 52, mx = Math.max(...data), mn = Math.min(...data), span = mx - mn || 1;
  const step = (W - 6) / Math.max(1, data.length - 1);
  const pts: Pt[] = data.map((x, i) => [3 + i * step, H - 6 - ((x - mn) / span) * (H - 16)]);
  const line = smoothPath(pts), k = hi ?? pts.length - 1, q = pts[k];
  const move = (e: PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * W;
    setHi(Math.max(0, Math.min(pts.length - 1, Math.round((x - 3) / step))));
  };
  return (
    <div className="spark-wrap">
      <svg className="spark" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden onPointerMove={move} onPointerLeave={() => setHi(null)}>
        <defs><linearGradient id={uid} x1={0} y1={0} x2={0} y2={1}><stop offset={0} className="spark-g0" /><stop offset={1} className="spark-g1" /></linearGradient></defs>
        {pts.length > 1 ? <path d={`${line} L${pts[pts.length - 1][0]} ${H} L${pts[0][0]} ${H} Z`} fill={`url(#${uid})`} /> : null}
        <path className="spark-l" d={line} pathLength={1} />
        {hi != null ? <line className="spark-x" x1={q[0]} x2={q[0]} y1={0} y2={H} /> : null}
      </svg>
      <span className="spark-dot" style={{ left: `${(q[0] / W) * 100}%`, top: `${(q[1] / H) * 100}%` }} />
      {hi != null ? (
        <span className={`spark-tip${q[0] / W > 0.6 ? " flip" : ""}`} style={{ left: `${(q[0] / W) * 100}%` }}>
          <b className="ai-mono">{num(data[k])}</b> {month(last - (data.length - 1) + k + 12)}
        </span>
      ) : null}
    </div>
  );
}

type Series = { key: string; label: string; cls: string; dash?: boolean; data: (number | null)[] };

// Monthly issuing: the area for this year, the dashed line for last year, one axis (documents), January to December.
export function TrendChart({ label, series }: { label: string; series: Series[] }) {
  const t = useTranslations("home.chart");
  const month = useMonth();
  const uid = useId();
  const [hi, setHi] = useState<number | null>(null);
  const [table, setTable] = useState(false);
  const [range, setRange] = useState(12);
  const box = useRef<HTMLDivElement>(null);
  const [cw, setCw] = useState(760);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver((e) => { const w = Math.round(e[0].contentRect.width); if (w > 0) setCw(Math.max(280, w)); });
    ro.observe(el);
    return () => ro.disconnect();
  }, [table]);

  const from = 12 - range;
  const shown = series.map((s) => ({ ...s, data: s.data.slice(from) }));
  const W = cw, H = cw < 560 ? 230 : 280, L = 40, Rp = cw < 560 ? 52 : 64, T = 18, B = 36, n = range;
  const all = shown.flatMap((s) => s.data.filter((x): x is number => x != null));
  const top = Math.max(4, Math.ceil((Math.max(0, ...all) * 1.12) / 4) * 4);
  const ticks = [0, top / 4, top / 2, (top * 3) / 4, top];
  const X = (i: number) => L + i * ((W - L - Rp) / (n - 1));
  const Y = (v: number) => T + (H - T - B) * (1 - v / top);
  const geo = shown.map((s) => {
    const pts: Pt[] = [];
    s.data.forEach((x, i) => { if (x != null) pts.push([X(i), Y(x)]); });
    return { s, pts, d: smoothPath(pts) };
  });
  const move = (e: PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * W;
    setHi(Math.max(0, Math.min(n - 1, Math.round((x - L) / ((W - L - Rp) / (n - 1))))));
  };
  const key = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      const d = e.key === "ArrowRight" ? 1 : -1;
      setHi(hi == null ? n - 1 : Math.max(0, Math.min(n - 1, hi + d)));
    }
    if (e.key === "Escape") setHi(null);
  };
  const sum = (s: Series) => s.data.reduce<number>((a, x) => a + (x ?? 0), 0);
  const tipLeft = hi == null ? 0 : (X(hi) / W) * 100;

  return (
    <div className="trend">
      <div className="trend-bar">
        <div className="trend-legend">
          {shown.map((s) => <span key={s.key} className="tl-item"><i className={`tl-sw ${s.cls}`} />{s.label}<b className="ai-mono">{num(sum(s))}</b></span>)}
        </div>
        <div className="seg-sm" role="group" aria-label={t("range")}>
          {([[6, t("months6")], [12, t("months12")]] as const).map(([v, l]) => (
            <button key={v} type="button" aria-pressed={range === v} onClick={() => { setRange(v); setHi(null); }}>{l}</button>
          ))}
          <button type="button" aria-pressed={table} onClick={() => setTable(!table)}><Rows3 className="ai-icon" aria-hidden />{t("table")}</button>
        </div>
      </div>
      {table ? (
        <div className="trend-table">
          <table>
            <thead><tr><th>{t("month")}</th>{shown.map((s) => <th key={s.key}>{s.label}</th>)}</tr></thead>
            <tbody>
              {shown[0].data.map((_, i) => (
                <tr key={i}><td>{month(from + i)}</td>{shown.map((s) => <td key={s.key} className="ai-mono">{s.data[i] == null ? "—" : num(s.data[i]!)}</td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="trend-plot" ref={box}>
          <svg viewBox={`0 0 ${W} ${H}`} role="img" tabIndex={0} aria-label={`${label}. ${t("keys")}`} onPointerMove={move} onPointerLeave={() => setHi(null)} onKeyDown={key} onBlur={() => setHi(null)}>
            <defs><linearGradient id={uid} x1={0} y1={0} x2={0} y2={1}><stop offset={0} className="tr-g0" /><stop offset={0.85} className="tr-g1" /></linearGradient></defs>
            {ticks.map((v, i) => (
              <g key={i}>
                <line className={i ? "tr-grid" : "tr-base"} x1={L} x2={W - Rp + 8} y1={Y(v)} y2={Y(v)} />
                <text className="tr-yl" x={L - 10} y={Y(v) + 4} textAnchor="end">{num(Math.round(v))}</text>
              </g>
            ))}
            {shown[0].data.map((_, i) => {
              const step = W < 560 ? (n <= 6 ? 2 : 3) : n <= 6 ? 1 : 2;
              return i % step === (n - 1) % step ? <text key={i} className={`tr-xl${hi === i ? " on" : ""}`} x={X(i)} y={H - 12} textAnchor="middle">{month(from + i)}</text> : null;
            })}
            {geo.map((g, gi) => {
              const last = g.pts[g.pts.length - 1];
              if (!last) return null;
              return (
                <g key={g.s.key} className={`tr-s ${g.s.cls}`}>
                  {gi === 0 ? <path className="tr-area" d={`${g.d} L${last[0]} ${Y(0)} L${g.pts[0][0]} ${Y(0)} Z`} fill={`url(#${uid})`} /> : null}
                  <path key={range} className={`tr-line${g.s.dash ? " dash" : ""}`} d={g.d} pathLength={1} />
                  <circle className="tr-end" cx={last[0]} cy={last[1]} r={4.5} />
                  <text className="tr-dl" x={last[0] + 9} y={last[1] + 4}>{g.s.label}</text>
                </g>
              );
            })}
            {hi != null ? (
              <g>
                <line className="tr-cross" x1={X(hi)} x2={X(hi)} y1={T - 6} y2={Y(0)} />
                {geo.map((g) => { const v = g.s.data[hi]; return v == null ? null : <circle key={g.s.key} className={`tr-hot ${g.s.cls}`} cx={X(hi)} cy={Y(v)} r={5.5} />; })}
              </g>
            ) : null}
          </svg>
          {hi != null ? (
            <div className={`trend-tip${tipLeft > 58 ? " flip" : ""}`} style={{ left: `${tipLeft}%` }} role="status">
              <div className="tt-h">{month(from + hi)}</div>
              {shown.map((s) => <div key={s.key} className="tt-r"><i className={`tl-sw ${s.cls}`} /><b className="ai-mono">{s.data[hi] == null ? "—" : num(s.data[hi]!)}</b><span>{s.label}</span></div>)}
              {shown[0].data[hi] != null && shown[1]?.data[hi] ? (
                <div className="tt-d ai-mono">
                  {(() => { const d = Math.round(((shown[0].data[hi]! - shown[1].data[hi]!) / shown[1].data[hi]!) * 100); return `${d >= 0 ? "+" : ""}${d}%`; })()} {t("vsLastYear")}
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}

type Part = { v: number; label: string; cls: string };

export function Donut({ label, unit, parts }: { label: string; unit: string; parts: Part[] }) {
  const [hi, setHi] = useState<number | null>(null);
  const total = parts.reduce((a, x) => a + x.v, 0);
  const R0 = 56, c = 75, gap = 0.045, minA = 0.14;
  const raw = parts.map((x) => Math.max(minA, total ? (x.v / total) * Math.PI * 2 : 0));
  const sc = (Math.PI * 2) / raw.reduce((a, x) => a + x, 0);
  const arc = (a: number, b: number) =>
    `M${(c + R0 * Math.cos(a)).toFixed(2)} ${(c + R0 * Math.sin(a)).toFixed(2)} A${R0} ${R0} 0 ${b - a > Math.PI ? 1 : 0} 1 ${(c + R0 * Math.cos(b)).toFixed(2)} ${(c + R0 * Math.sin(b)).toFixed(2)}`;
  const segs = raw.reduce<{ a: number; d: string[] }>((acc, r) => {
    const b = acc.a + r * sc;
    return { a: b, d: [...acc.d, arc(acc.a + gap / 2, b - gap / 2)] };
  }, { a: -Math.PI / 2, d: [] }).d;
  const cur = hi == null ? null : parts[hi];
  const pct = (v: number) => (total ? Math.round((v / total) * 100) : 0);
  return (
    <div className="donut-wrap">
      <svg className="donut" viewBox="0 0 150 150" role="img" aria-label={label} onPointerLeave={() => setHi(null)}>
        <circle className="donut-bg" cx={c} cy={c} r={R0} />
        {total ? segs.map((d, i) => <path key={i} d={d} className={`donut-s ${parts[i].cls}${hi === i ? " on" : hi != null ? " dim" : ""}`} onPointerEnter={() => setHi(i)} />) : null}
        <text className="donut-n" x={c} y={c + 2} textAnchor="middle">{num(cur ? cur.v : total)}</text>
        <text className="donut-t" x={c} y={c + 21} textAnchor="middle">{cur ? `${cur.label} · ${pct(cur.v)}%` : unit}</text>
      </svg>
      <ul className="legend">
        {parts.map((x, i) => (
          <li key={x.cls} className={hi === i ? "on" : ""} tabIndex={0} onPointerEnter={() => setHi(i)} onPointerLeave={() => setHi(null)} onFocus={() => setHi(i)} onBlur={() => setHi(null)}>
            <span className={`sw ${x.cls}`} /><span>{x.label}</span><b className="ai-mono">{num(x.v)}</b>
            <span className="pct ai-mono">{pct(x.v)}%</span>
            <span className="lg-bar"><i className={`sw ${x.cls}`} style={{ width: `${Math.max(2, pct(x.v))}%` }} /></span>
          </li>
        ))}
      </ul>
    </div>
  );
}

type Pair = [string, string];

// Two counts per month, side by side. `months` are "yyyy-MM", oldest first.
export function Columns({ label, names, data }: { label: string; names: Pair; data: { month: string; a: number; b: number }[] }) {
  const t = useTranslations("home.chart");
  const month = useMonth();
  const [table, setTable] = useState(false);
  const W = 500, H = 250, L = 36, R = 8, T = 14, B = 34;
  const top = Math.max(4, Math.ceil(Math.max(...data.flatMap((d) => [d.a, d.b])) / 4) * 4);
  const Y = (v: number) => T + (H - T - B) * (1 - v / top);
  const step = (W - L - R) / data.length, w = Math.min(14, (step - 8) / 2);
  const bar = (x: number, v: number, cls: string) => {
    const y = Y(v), r = Math.min(4, Y(0) - y);
    return v ? <path className={`col ${cls}`} d={`M${x} ${Y(0)}V${y + r}Q${x} ${y} ${x + r} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${Y(0)}Z`} /> : null;
  };
  const name = (d: { month: string }) => month(Number(d.month.slice(5)) - 1);
  return (
    <div className="trend">
      <div className="trend-bar">
        <div className="trend-legend">
          {names.map((n, i) => <span key={n} className="tl-item"><i className={`tl-sw solid ${i ? "c2" : "c1"}`} />{n}<b className="ai-mono">{num(data.reduce((s, d) => s + (i ? d.b : d.a), 0))}</b></span>)}
        </div>
        <div className="seg-sm"><button type="button" aria-pressed={table} onClick={() => setTable(!table)}><Rows3 className="ai-icon" aria-hidden />{t("table")}</button></div>
      </div>
      {table ? (
        <div className="trend-table"><table>
          <thead><tr><th>{t("month")}</th>{names.map((n) => <th key={n}>{n}</th>)}</tr></thead>
          <tbody>{data.map((d) => <tr key={d.month}><td>{name(d)}</td><td className="ai-mono">{d.a}</td><td className="ai-mono">{d.b}</td></tr>)}</tbody>
        </table></div>
      ) : (
        <div className="trend-plot">
          <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label}>
            {[0, 1, 2, 3, 4].map((i) => (
              <g key={i}><line className={i ? "tr-grid" : "tr-base"} x1={L} x2={W - R} y1={Y((top / 4) * i)} y2={Y((top / 4) * i)} /><text className="tr-yl" x={L - 10} y={Y((top / 4) * i) + 4} textAnchor="end">{(top / 4) * i}</text></g>
            ))}
            {data.map((d, i) => {
              const c = L + step * i + step / 2;
              return (
                <g key={d.month}>
                  {bar(c - w - 1, d.a, "c1")}{bar(c + 1, d.b, "c2")}
                  <text className="tr-xl" x={c} y={H - 12} textAnchor="middle">{name(d)}</text>
                  <rect x={c - step / 2} y={0} width={step} height={H - B} fill="transparent" data-tip={`${name(d)}\n${names[0]}: ${d.a}\n${names[1]}: ${d.b}`} />
                </g>
              );
            })}
          </svg>
        </div>
      )}
    </div>
  );
}
