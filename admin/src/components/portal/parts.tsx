"use client";

import { ArrowLeft, Check, Clock, Lock, Minus } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { ViewTransition, type ReactNode } from "react";

import { gateTone, portalHref, verdictTone, type PortalAssessment, type PortalHome, type PortalSection, type TrendPoint } from "@/lib/portal";

import { Columns, Dial, Legend, Line } from "./charts";
import { Card, Code, LinkBtn, Num, Tag, useDates, useFirst, vars } from "./kit";
import { sectionIcon } from "./shell";

const gateIcon = { ok: Check, wait: Clock, bad: Lock, none: Minus } as const;

// The institute's decision on the last approved assessment, and the seven gates under it.
export function Hero({ assessment, full }: { assessment: PortalAssessment; full?: boolean }) {
  const t = useTranslations("portal.hero");
  const quality = useTranslations("assessments");
  const first = useFirst("gates");
  const { date } = useDates();
  const { score, gateNames } = assessment;
  const open = score.partial + score.unmet;
  return (
    <section className={`fp-hero${first ? " fp-first" : ""}`}>
      <Dial assessment={assessment} />
      <div className="fp-say">
        <p className="fp-eb">{t("decision")} <Code>{assessment.number}</Code> · {date(assessment.auditDate)}</p>
        <h2>{t(`title.${score.verdict}`, { critical: score.criticalOpen, open })}</h2>
        <p>{t(`text.${score.verdict}`, { open, auditor: assessment.leadAuditor })}</p>
        <div className="fp-row">
          {open ? <LinkBtn href="/portal/findings" k="fp-p">{t("findings")}</LinkBtn> : null}
          {full ? null : <LinkBtn href="/portal/readiness" k="fp-on-navy">{t("details")}</LinkBtn>}
        </div>
      </div>
      <ol className="fp-rail">
        {gateNames.map((name, i) => {
          const tone = gateTone[score.gates[i]] as keyof typeof gateIcon;
          const Icon = gateIcon[tone];
          return <li key={name} className={`fp-${tone}`} style={vars({ "--n": i })}><i><Icon className="fp-i" /></i><b>{name}</b><small>{quality(`gate.${score.gates[i]}`)}</small></li>;
        })}
      </ol>
    </section>
  );
}

// A number that opens its page: the card itself grows into that page's heading.
export function Kpi({ section, label, value, unit, note, bar }: { section: PortalSection; label: string; value: number; unit?: string; note?: ReactNode; bar?: number }) {
  const Icon = sectionIcon[section];
  return (
    <ViewTransition name={`fp-${section}`} share="fp-morph" default="none">
      <Link href={portalHref(section)} className="fp-kpi">
        <span><Icon className="fp-i" />{label}<ArrowLeft className="fp-i fp-flip" /></span>
        <b><Num v={value} id={`k-${section}`} /> {unit ? <em>{unit}</em> : null}</b>
        {bar !== undefined ? <span className="fp-bar"><i style={{ width: `${bar}%`, background: "var(--c1)" }} /></span> : null}
        <small>{note}</small>
      </Link>
    </ViewTransition>
  );
}

export function TrendCard({ trend }: { trend: TrendPoint[] }) {
  const t = useTranslations("portal.trend");
  const quality = useTranslations("assessments");
  const { date } = useDates();
  const tones = [["Ready", "--ok"], ["Conditional", "--warn"], ["NotReady", "--bad"]] as const;
  return (
    <Card title={t("title")} sub={t("sub")} table={{
      h: [t("assessment"), t("date"), t("share"), t("verdict")],
      r: trend.map((a) => [<Code key="n">{a.number}</Code>, date(a.date), `${a.percent}%`, <Tag key="v" k={verdictTone[a.verdict]}>{quality(`verdict.${a.verdict}`)}</Tag>]),
    }}>
      {trend.length ? (
        <>
          <Line id="trend" points={trend.map((a) => ({ date: a.date, value: a.percent, tone: verdictTone[a.verdict], tip: `${a.percent}% · ${quality(`verdict.${a.verdict}`)}|${a.number}|${date(a.date)}` }))} />
          <Legend items={tones.filter(([v]) => trend.some((a) => a.verdict === v)).map(([v, c]) => [`var(${c})`, quality(`verdict.${v}`)])} />
        </>
      ) : <p className="fp-empty">{t("empty")}</p>}
    </Card>
  );
}

export function FlowCard({ months }: { months: PortalHome["findingMonths"] }) {
  const t = useTranslations("portal.flow");
  const { month } = useDates();
  return (
    <Card title={t("title")} sub={t("sub")} table={{ h: [t("month"), t("opened"), t("closed")], r: months.map((m) => [month(m.month), m.opened, m.closed]) }}>
      <Columns id="flow" pair data={months.map((m) => ({
        label: month(m.month),
        bars: [{ value: m.opened, color: "var(--c1)", tip: `${month(m.month)}|${t("opened")}: ${m.opened}` }, { value: m.closed, color: "var(--c2)", tip: `${month(m.month)}|${t("closed")}: ${m.closed}` }],
      }))} />
      <Legend items={[["var(--c1)", t("opened")], ["var(--c2)", t("closed")]]} />
    </Card>
  );
}
