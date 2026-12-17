import type { LucideIcon } from "lucide-react";

import { Sparkline } from "@/components/sparkline";

const tones = {
  gold: "bg-accent/20 text-gold-light",
  valid: "bg-valid-bg text-valid",
  pending: "bg-pending-bg text-pending",
  revoked: "bg-revoked-bg text-revoked",
} as const;

// The design system's StatCard: label and icon tile on the top row, the number in gold, a delta chip when there
// is a comparison, and a sparkline across the bottom. A number with no series behind it gets no sparkline and no
// delta - the card never invents a trend.
export function StatCard({
  label,
  value,
  icon: Icon,
  tone = "gold",
  delta,
  series,
  caption,
}: {
  label: string;
  value: number | string;
  icon: LucideIcon;
  tone?: keyof typeof tones;
  delta?: number;
  series?: number[];
  caption?: string;
}) {
  const up = (delta ?? 0) >= 0;
  return (
    <div className="flex flex-col gap-3 rounded-xl bg-surface p-5 shadow-card">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm text-ink-muted">{label}</p>
        <span className={`grid size-9 shrink-0 place-items-center rounded-lg ${tones[tone]}`}>
          <Icon size={18} aria-hidden />
        </span>
      </div>
      <div className="flex items-end justify-between gap-3">
        <p className="font-mono text-[30px] font-bold leading-none text-gold-light">{value}</p>
        {typeof delta === "number" ? (
          <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${up ? "bg-valid-bg text-valid" : "bg-revoked-bg text-revoked"}`}>
            {up ? "▲" : "▼"} {Math.abs(delta)}%
          </span>
        ) : null}
      </div>
      {series && series.length > 1 ? <Sparkline points={series} /> : null}
      {caption ? <p className="text-xs text-ink-muted">{caption}</p> : null}
    </div>
  );
}
