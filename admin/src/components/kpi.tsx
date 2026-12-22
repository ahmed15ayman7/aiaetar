import Link from "next/link";
import type { ReactNode } from "react";

// The prototype's "Kpi": a card that opens the register behind the number.
export function Kpi({ href, icon, tone = "", label, value, delta, spark, foot }: {
  href?: string; icon: ReactNode; tone?: string; label: string; value: number | string; delta?: number | null; spark?: ReactNode; foot: string;
}) {
  const body = (
    <>
      <div className="kpi-top">
        <span className={`kpi-ic ${tone}`}>{icon}</span>
        <span className="kpi-l">{label}</span>
        {delta != null ? <span className={`delta ${delta >= 0 ? "up" : "down"}`}>{`${delta >= 0 ? "▲" : "▼"} ${Math.abs(delta)}%`}</span> : null}
      </div>
      <div className="kpi-v">{typeof value === "number" ? value.toLocaleString("en-US") : value}</div>
      {spark}
      <div className="kpi-f">{foot}</div>
    </>
  );
  return href ? <Link href={href} className="kpi-card">{body}</Link> : <div className="kpi-card" style={{ cursor: "default" }}>{body}</div>;
}
