"use client";

import { useTranslations } from "next-intl";

import { HBars, Legend } from "@/components/portal/charts";
import { Card, Code, Late, Page, Table, Tag, useDates, vars } from "@/components/portal/kit";
import { Hero, TrendCard } from "@/components/portal/parts";
import { verdictTone, type PortalReadiness } from "@/lib/portal";

export function ReadinessView({ data }: { data: PortalReadiness }) {
  const t = useTranslations("portal.readiness");
  const quality = useTranslations("assessments");
  const { date } = useDates();
  const { assessment, missing, plan, trend } = data;
  if (!assessment) return <Page section="readiness" title={t("title")} sub={t("sub")}><Card title={t("none")}><p className="fp-pad">{t("noneSub")}</p></Card></Page>;
  const groups = data.groups.filter((g) => g.percent != null).sort((a, b) => a.percent! - b.percent!);
  const without = data.groups.filter((g) => g.percent == null).map((g) => g.name);
  return (
    <Page section="readiness" title={t("title")} sub={t("sub")}>
      <Hero assessment={assessment} full />
      <div className="fp-g2">
        <Card title={t("groups")} sub={t("groupsSub")} table={{ h: [t("group"), t("met"), t("previous")], r: groups.map((g) => [g.name, `${g.percent}%`, g.previousPercent == null ? "—" : `${g.previousPercent}%`]) }}>
          <HBars id="groups" rows={groups.map((g) => ({
            label: g.name, value: g.percent!, missing: 100 - g.percent!, previous: g.previousPercent, note: `${g.percent}%`,
            tip: `${g.name}|${t("now")}: ${g.percent}%${g.previousPercent == null ? "" : `|${t("before")}: ${g.previousPercent}%`}`,
          }))} />
          <Legend items={[["var(--c2)", t("met")], ["var(--c1)", t("missingShort")]]} />
          {without.length ? <p className="fp-hint fp-pad">{t("notApplicable", { groups: without.join("، ") })}</p> : null}
        </Card>
        <Card title={t("missing")} sub={t("missingSub", { count: missing.length })}>
          <ul className="fp-list" style={{ maxHeight: 520, overflow: "auto" }} tabIndex={0} aria-label={t("missing")}>
            {missing.map((m, i) => (
              <li key={m.position} style={vars({ "--n": i })}>
                <div className="fp-grow"><b>{m.text}</b><small>{m.party}{m.note ? ` · ${m.note}` : ""}</small></div>
                <Tag k={m.critical ? "bad" : "warn"}>{quality(`result.${m.result}`)}{m.critical ? ` · ${t("critical")}` : ""}</Tag>
              </li>
            ))}
            {missing.length ? null : <li className="fp-empty">{t("allMet")}</li>}
          </ul>
        </Card>
      </div>
      <TrendCard trend={trend} />
      <Card title={t("plan")}>
        <Table h={[t("action"), t("owner"), t("due"), t("priority")]} empty={t("noPlan")} r={plan.map((x) => [
          <b key="a">{x.action}</b>, x.responsible || "—", x.dueOn ? <span key="d">{date(x.dueOn)}<br /><Late iso={x.dueOn} /></span> : "—",
          <Tag key="p" k={x.critical ? "bad" : "warn"}>{x.critical ? t("critical") : t("normal")}</Tag>,
        ])} />
      </Card>
      <Card title={t("log")} sub={data.measurementTotal ? t("measurement", { answered: data.measurementAnswered ?? 0, total: data.measurementTotal }) : undefined}>
        <Table h={[t("number"), t("date"), t("met"), t("verdict")]} r={[...trend].reverse().map((a) => [<Code key="n">{a.number}</Code>, date(a.date), `${a.percent}%`, <Tag key="v" k={verdictTone[a.verdict]}>{quality(`verdict.${a.verdict}`)}</Tag>])} />
      </Card>
      {data.conclusion ? <Card title={t("conclusion")}><p className="fp-pad" style={{ whiteSpace: "pre-line" }}>{data.conclusion}</p></Card> : null}
      <p className="fp-note">{t("internal")}</p>
    </Page>
  );
}
