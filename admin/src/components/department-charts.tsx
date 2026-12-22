import { Check, Circle, Minus, X } from "lucide-react";
import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import type { ReactNode } from "react";

import { Key } from "@/components/result-key";
import type { AssessmentProfile, GroupResult, Upcoming } from "@/lib/quality";

// The department pages' own charts. Every mark carries data-tip (see ChartTips) and its number is on screen as text.

export function ChartCard({ title, sub, link, wide, children }: { title: string; sub: string; link?: [string, string]; wide?: boolean; children: ReactNode }) {
  return (
    <section className={`ai-card pro-card${wide ? " wide" : ""}`} style={{ minWidth: 0 }}>
      <div className="pro-h"><div><h2>{title}</h2><p>{sub}</p></div></div>
      {children}
      {link ? <Link className="card-link" href={link[1]}>{link[0]}</Link> : null}
    </section>
  );
}

export const Empty = ({ children }: { children: ReactNode }) => <p className="muted small" style={{ margin: 0 }}>{children}</p>;

const percent = (part: number, whole: number) => (whole ? Math.round((part / whole) * 100) : 0);

export function StackRow({ label, parts, right }: { label: string; parts: { cls: string; v: number; label: string }[]; right: string }) {
  const total = parts.reduce((a, p) => a + p.v, 0);
  return (
    <div className="stack-row">
      <span>{label}</span>
      <div className="stack-bar">
        {parts.filter((p) => p.v).map((p) => <i key={p.cls} className={p.cls} style={{ flex: p.v }} data-tip={`${label}\n${p.label}: ${p.v} (${percent(p.v, total)}%)`} />)}
        {total ? null : <i className="fill-rest" style={{ flex: 1 }} />}
      </div>
      <b>{right}</b>
    </div>
  );
}

// The answers in the latest assessments, one bar per group of the form.
export async function ResultBars({ groups }: { groups: GroupResult[] }) {
  const t = await getTranslations("assessments");
  const names = { met: t("result.Met"), partial: t("result.Partial"), unmet: t("result.Unmet") };
  return (
    <div className="stack-rows">
      {groups.map((g) => {
        const total = g.met + g.partial + g.unmet;
        return (
          <StackRow key={g.name} label={g.name} right={total ? `${percent(g.met, total)}%` : "—"} parts={[
            { cls: "fill-met", v: g.met, label: names.met }, { cls: "fill-partial", v: g.partial, label: names.partial }, { cls: "fill-unmet", v: g.unmet, label: names.unmet },
          ]} />
        );
      })}
      <Key items={[["fill-met", names.met], ["fill-partial", names.partial], ["fill-unmet", names.unmet]]} />
    </div>
  );
}

const gateIcon = { Passed: Check, InProgress: Minus, Blocked: X, NotStarted: Circle };
const gates = ["Passed", "InProgress", "Blocked", "NotStarted"] as const;

// The latest assessments against the seven readiness gates.
export async function GateMatrix({ rows }: { rows: AssessmentProfile[] }) {
  const t = await getTranslations("assessments");
  return (
    <>
      <div style={{ overflowX: "auto" }}>
        <table className="gate-table">
          <thead><tr><th scope="col">{t("facility")}</th>{[1, 2, 3, 4, 5, 6, 7].map((n) => <th key={n} scope="col"><span className="ai-mono">G{n}</span><br />{t(`gates.${n}`)}</th>)}</tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td><Link href={`/assessments/${r.id}`}><b>{r.facilityName}</b><small className="ai-mono"><bdi dir="ltr">{r.number}</bdi></small></Link></td>
                {r.score.gates.map((g, i) => {
                  const Icon = gateIcon[g];
                  const label = `${t(`gates.${i + 1}`)}: ${t(`gate.${g}`)}`;
                  return <td key={i}><div className={`gate ${g}`} role="img" aria-label={label} data-tip={`${r.facilityName}\n${label}`}><Icon className="ai-icon" aria-hidden /></div></td>;
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="chart-key">
        {gates.map((g) => { const Icon = gateIcon[g]; return <span key={g}><span className={`gate sm ${g}`}><Icon className="ai-icon" aria-hidden /></span>{t(`gate.${g}`)}</span>; })}
      </div>
    </>
  );
}

// Each step is measured against the first one; the small number is the share of the step before it.
export function Funnel({ steps }: { steps: [string, number][] }) {
  const top = steps[0]?.[1] || 1;
  return (
    <div className="funnel">
      {steps.map(([label, v], i) => {
        const share = i ? `${percent(v, steps[i - 1][1])}%` : "";
        return (
          <div key={label} className="funnel-row" data-tip={`${label}: ${v}${share ? ` · ${share}` : ""}`}>
            <span>{label}</span><span className="t"><i style={{ width: `${Math.min(100, (v / top) * 100)}%` }} /></span><span><b>{v}</b> <small>{share}</small></span>
          </div>
        );
      })}
    </div>
  );
}

export function Progress({ rows }: { rows: { id: string; title: string; value: string; share: number; code: string; note: string; href?: string }[] }) {
  return (
    <div className="progs">
      {rows.map((r) => (
        <div key={r.id} className="prog-row">
          <div className="prog-top"><b>{r.href ? <Link href={r.href}>{r.title}</Link> : r.title}</b><span className="ai-mono" dir="ltr">{r.value}</span></div>
          <div className="meter gold" data-tip={`${r.title}: ${r.value}`}><i style={{ width: `${Math.min(100, r.share * 100)}%` }} /></div>
          <div className="prog-meta"><span className="ai-mono" dir="ltr">{r.code}</span><span>{r.note}</span></div>
        </div>
      ))}
    </div>
  );
}

const upcomingHref = (u: Upcoming) =>
  u.kind === "FindingDue" ? `/findings/${u.recordId}` : u.kind === "BadgeExpiry" ? `/badges/${u.recordId}` : u.kind.startsWith("Cohort") ? null : `/assessments/${u.recordId}`;

export async function UpcomingList({ rows }: { rows: Upcoming[] }) {
  const [t, locale] = await Promise.all([getTranslations("departments"), getLocale()]);
  const month = new Intl.DateTimeFormat(locale === "ar" ? "ar-EG" : "en-GB", { month: "short", timeZone: "UTC" });
  if (!rows.length) return <Empty>{t("upcomingEmpty")}</Empty>;
  return (
    <div className="upc">
      {rows.map((u) => {
        const href = upcomingHref(u);
        const body = (
          <>
            <span className={`date-tile ${u.kind === "FindingDue" ? "contract" : u.kind.startsWith("Cohort") || u.kind === "BadgeExpiry" ? "program" : "review"}`}>
              <b className="ai-mono">{u.on.slice(8)}</b><span>{month.format(new Date(u.on))}</span>
            </span>
            <span className="q-main"><b>{t(`upcoming.${u.kind}`)} · {u.title}</b><span className="ai-mono"><bdi dir="ltr">{u.reference}</bdi></span></span>
          </>
        );
        const key = `${u.kind}${u.recordId}${u.on}`;
        return href ? <Link key={key} href={href} className="upc-row">{body}</Link> : <div key={key} className="upc-row">{body}</div>;
      })}
    </div>
  );
}
