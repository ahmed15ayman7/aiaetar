import type { LucideIcon } from "lucide-react";
import Link from "next/link";

import { Sparkline } from "@/components/sparkline";

// The prototype's kpi-ic tones (navy is the default).
const tones = { gold: "gold", valid: "green", pending: "", revoked: "red" } as const;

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
  href,
}: {
  label: string;
  value: number | string;
  icon: LucideIcon;
  tone?: keyof typeof tones;
  delta?: number;
  series?: number[];
  caption?: string;
  // The prototype's kpi-card is a button; with a destination it is a link to the list behind the number.
  href?: string;
}) {
  const up = (delta ?? 0) >= 0;
  const body = (
    <>
      <div className="kpi-top">
        <span className={`kpi-ic ${tones[tone]}`}><Icon size={18} aria-hidden /></span>
        <span className="kpi-l">{label}</span>
        {typeof delta === "number" ? <span className={`delta ${up ? "up" : "down"}`}>{up ? "▲" : "▼"} {Math.abs(delta)}%</span> : null}
      </div>
      <div className="kpi-v">{value}</div>
      {series && series.length > 1 ? <Sparkline points={series} /> : null}
      {caption ? <div className="kpi-f">{caption}</div> : null}
    </>
  );
  return href ? <Link href={href} className="kpi-card">{body}</Link> : <div className="kpi-card">{body}</div>;
}
