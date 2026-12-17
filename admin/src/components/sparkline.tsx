// The StatCard's trend line: a smoothed path with the design system's soft area fill, gold on navy.
export function Sparkline({ points, width = 220, height = 40 }: { points: number[]; width?: number; height?: number }) {
  const min = Math.min(...points);
  const max = Math.max(...points);
  const span = max - min || 1;
  const step = width / (points.length - 1);
  const xy = points.map((p, i) => [i * step, height - ((p - min) / span) * (height - 6) - 3] as const);
  const line = xy.map(([x, y], i) => `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  const area = `${line} L${width},${height} L0,${height} Z`;
  return (
    <svg viewBox={`0 0 ${width} ${height}`} width="100%" height={height} role="presentation" aria-hidden className="overflow-visible">
      <path d={area} fill="url(#spark-fill)" />
      <path d={line} fill="none" stroke="var(--color-accent)" strokeWidth="2" strokeLinecap="round" />
      <circle cx={xy[xy.length - 1][0]} cy={xy[xy.length - 1][1]} r="3" fill="var(--color-accent)" />
      <defs>
        <linearGradient id="spark-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--color-accent)" stopOpacity="0.28" />
          <stop offset="100%" stopColor="var(--color-accent)" stopOpacity="0" />
        </linearGradient>
      </defs>
    </svg>
  );
}
