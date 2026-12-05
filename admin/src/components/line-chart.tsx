// The walkthrough's monthly chart: this year as a solid gold line with a soft area under it, last year as a dashed
// blue line behind it, month labels along the bottom. Same shape as the design system's chart card.
export function LineChart({
  thisYear,
  lastYear,
  label,
  seriesLabels,
  monthLabels,
  width = 900,
  height = 240,
}: {
  thisYear: number[];
  lastYear: number[];
  label: string;
  seriesLabels: [string, string];
  monthLabels?: string[];
  width?: number;
  height?: number;
}) {
  const pad = { top: 16, bottom: 26, start: 24, end: 24 };
  // A year with no rows yet is a flat line at zero, not a division by zero.
  const max = Math.max(1, ...thisYear, ...lastYear) * 1.1;
  const step = (width - pad.start - pad.end) / (thisYear.length - 1);
  const y = (v: number) => pad.top + (1 - v / max) * (height - pad.top - pad.bottom);
  const path = (series: number[]) =>
    series.map((v, i) => `${i === 0 ? "M" : "L"}${(pad.start + i * step).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  const area = `${path(thisYear)} L${(pad.start + (thisYear.length - 1) * step).toFixed(1)},${height - pad.bottom} L${pad.start},${height - pad.bottom} Z`;

  return (
    <figure className="flex flex-col gap-2">
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={label} className="w-full">
        <defs>
          <linearGradient id="issuance-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--color-accent)" stopOpacity="0.35" />
            <stop offset="100%" stopColor="var(--color-accent)" stopOpacity="0.02" />
          </linearGradient>
        </defs>
        <path d={area} fill="url(#issuance-fill)" />
        <path d={path(lastYear)} fill="none" stroke="var(--color-line-strong)" strokeWidth="2" strokeDasharray="6 6" />
        <path d={path(thisYear)} fill="none" stroke="var(--color-accent)" strokeWidth="2.5" strokeLinecap="round" />
        {thisYear.map((v, i) => (
          <circle key={i} cx={pad.start + i * step} cy={y(v)} r="3" fill="var(--color-accent)" />
        ))}
        {thisYear.map((_, i) => (
          <text key={i} x={pad.start + i * step} y={height - 8} textAnchor="middle" className="fill-ink-muted" fontSize="11">
            {monthLabels?.[i] ?? i + 1}
          </text>
        ))}
      </svg>
      <figcaption className="flex flex-wrap items-center gap-4 text-xs text-ink-muted">
        <span className="flex items-center gap-2"><span className="h-0.5 w-6 rounded bg-accent" />{seriesLabels[0]}</span>
        <span className="flex items-center gap-2"><span className="h-0.5 w-6 rounded border-t-2 border-dashed border-line-strong" />{seriesLabels[1]}</span>
      </figcaption>
    </figure>
  );
}
