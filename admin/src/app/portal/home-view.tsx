"use client";

import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";

import { Legend, Life } from "@/components/portal/charts";
import { Btn, Card, Late, LinkBtn, Page, useDates, useMoney, useOpen, vars } from "@/components/portal/kit";
import { FlowCard, Hero, Kpi, TrendCard } from "@/components/portal/parts";
import { sectionIcon, taskHref, taskSection, taskTone } from "@/components/portal/shell";
import { addMonths, monthDays } from "@/lib/calendar";
import { cairoToday, daysUntil, manages, type Portal, type PortalBadge, type PortalHome } from "@/lib/portal";

export function HomeView({ portal, home, badges }: { portal: Portal; home: PortalHome; badges: PortalBadge[] }) {
  const t = useTranslations("portal.home");
  const { date } = useDates();
  const money = useMoney();
  const open = useOpen();
  const manager = manages(portal.role);
  const kpis = [open("findings"), open("training"), open("badges"), open("payments") || open("requests")].filter(Boolean).length;
  const next = home.validity.find((v) => v.kind === "Badge");
  const renewing = badges.find((b) => b.number === next?.number);
  const accepted = renewing?.conditions.filter((c) => c.state === "Accepted").length ?? 0;
  return (
    <Page
      title={manager ? portal.facility : portal.department ?? portal.facility}
      sub={t("sub", { date: date(cairoToday()) })}
      act={<LinkBtn href="/portal/requests?new=Question" k="fp-p" icon={<Plus className="fp-i" />}>{t("newRequest")}</LinkBtn>}
    >
      {!open("readiness") ? null : home.assessment ? <Hero assessment={home.assessment} /> : <Card title={t("noAssessment")}><p className="fp-pad">{t("noAssessmentSub")}</p></Card>}
      <div className={`fp-kpis${kpis > 2 ? "" : " fp-two"}`}>
        {!open("findings") ? null : <Kpi section="findings" label={t("findings")} value={home.openFindings} note={home.overdueFindings ? <span className="fp-late">{t("overdue", { count: home.overdueFindings })}</span> : t("noneOverdue")} />}
        {!open("training") ? null : <Kpi section="training" label={t("training")} value={home.traineesCompleted} unit={t("ofTrainees", { count: home.trainees })} bar={home.trainees ? (home.traineesCompleted / home.trainees) * 100 : 0} note={home.trainees ? t("trainingNote") : t("noTrainees")} />}
        {!open("badges") ? null : next
          ? <Kpi section="badges" label={t("badge")} value={Math.max(0, daysUntil(next.until))} unit={t("days")} note={renewing?.conditions.length ? t("conditions", { done: accepted, all: renewing.conditions.length }) : next.title} />
          : <Kpi section="badges" label={t("badges")} value={0} note={t("noBadges")} />}
        {home.amountDue != null
          ? <Kpi section="payments" label={t("due")} value={home.amountDue} unit={t("currency")} note={home.amountDue ? t("dueNote") : t("nothingDue")} />
          : home.openRequests != null ? <Kpi section="requests" label={t("requests")} value={home.openRequests} note={t("requestsNote")} /> : null}
      </div>
      <div className="fp-g32"><Tasks home={home} money={money} /><Dates home={home} /></div>
      {open("readiness") || open("findings") ? (
        <div className={open("readiness") && open("findings") ? "fp-g2" : ""}>
          {open("readiness") ? <TrendCard trend={home.trend} /> : null}
          {open("findings") ? <FlowCard months={home.findingMonths} /> : null}
        </div>
      ) : null}
      {open("badges") ? (
        <Card title={t("life")} sub={t("lifeSub")} table={{ h: [t("document"), t("from"), t("until")], r: home.validity.map((v) => [v.title, date(v.from), date(v.until)]) }}>
          {home.validity.length ? <><Life id="life" items={home.validity} /><Legend items={[["var(--c2)", t("valid")], ["var(--c1)", t("soon")], ["var(--bad)", t("today")]]} /></> : <p className="fp-empty">{t("noValidity")}</p>}
        </Card>
      ) : null}
    </Page>
  );
}

function Tasks({ home, money }: { home: PortalHome; money: (n: number) => string }) {
  const t = useTranslations("portal.tasks");
  const names = useTranslations("portal");
  const [all, setAll] = useState(false);
  const shown = all ? home.tasks : home.tasks.slice(0, 5);
  return (
    <Card title={t("title")} sub={home.amountDue ? t("subDue", { amount: money(home.amountDue) }) : t("sub")} act={home.tasks.length > 5 ? <Btn k="fp-s" aria-expanded={all} onClick={() => setAll(!all)}>{all ? t("less") : t("all", { count: home.tasks.length })}</Btn> : null}>
      <ul className="fp-list">
        {shown.map((x, i) => {
          const Icon = sectionIcon[taskSection[x.kind]];
          return (
            <li key={x.kind + x.id} style={vars({ "--n": i })}>
              <span className={`fp-sq fp-${taskTone[x.kind]}`}><Icon className="fp-i" /></span>
              <div className="fp-grow"><b>{names(`task.${x.kind}`, { title: x.title })}</b>{x.number ? <small><bdi>{x.number}</bdi></small> : null}</div>
              {x.dueOn ? <Late iso={x.dueOn} /> : null}
              <LinkBtn href={taskHref(x)} k="fp-s">{t(`do.${x.kind}`)}</LinkBtn>
            </li>
          );
        })}
        {home.tasks.length ? null : <li className="fp-empty">{t("empty")}</li>}
      </ul>
    </Card>
  );
}

type Mark = { date: string; title: string; note?: string | null };

// A month at a time with the days that hold something marked; the day's list is under it.
function Dates({ home }: { home: PortalHome }) {
  const t = useTranslations("portal.dates");
  const names = useTranslations("portal");
  const picker = useTranslations("picker");
  const locale = useLocale();
  const { date, month, due } = useDates();
  const today = cairoToday();
  const marks: Mark[] = [
    ...home.visits.map((v) => ({ date: v.dueOn, title: t(`visit.${v.kind}`), note: v.note })),
    ...home.tasks.filter((x) => x.kind !== "Badge" && x.dueOn).map((x) => ({ date: x.dueOn!, title: names(`task.${x.kind}`, { title: x.title }), note: x.number })),
    ...home.validity.map((v) => ({ date: v.until.slice(0, 10), title: t("ends", { title: v.title }), note: v.number })),
  ].sort((a, b) => a.date.localeCompare(b.date));
  const [day, setDay] = useState(marks.find((m) => m.date >= today)?.date ?? today);
  const [shown, setShown] = useState(day);
  const on = marks.filter((m) => m.date === day);
  const list = on.length ? on : marks.filter((m) => m.date > day).slice(0, 1);
  const tag = locale === "ar" ? "ar-EG-u-nu-latn" : "en-GB";
  const heading = new Intl.DateTimeFormat(tag, { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${shown.slice(0, 7)}-01`));
  const weekday = new Intl.DateTimeFormat(tag, { weekday: "narrow", timeZone: "UTC" });
  const days = monthDays(shown);
  return (
    <Card title={t("title")} sub={t("sub")}>
      <div className="fp-dates">
        <div className="fp-cal">
          <div className="ai-dp-head">
            <button type="button" className="ai-dp-nav" aria-label={picker("previousMonth")} onClick={() => setShown(addMonths(shown, -1))}><ChevronRight className="fp-i ltr:-scale-x-100" /></button>
            <b className="ai-dp-title" aria-live="polite">{heading}</b>
            <button type="button" className="ai-dp-nav" aria-label={picker("nextMonth")} onClick={() => setShown(addMonths(shown, 1))}><ChevronLeft className="fp-i ltr:-scale-x-100" /></button>
          </div>
          <div className="ai-dp-grid">
            <div className="ai-dp-row ai-dp-wk" aria-hidden>{days.slice(0, 7).map((d) => <span key={d}>{weekday.format(new Date(d))}</span>)}</div>
            {Array.from({ length: 6 }, (_, w) => (
              <div className="ai-dp-row" key={w}>
                {days.slice(w * 7, w * 7 + 7).map((d) => {
                  const count = marks.filter((m) => m.date === d).length;
                  return <button type="button" key={d} aria-pressed={d === day} aria-label={`${date(d)}${count ? ` · ${t("count", { count })}` : ""}`} onClick={() => setDay(d)}
                    className={`ai-dp-d${d.slice(0, 7) === shown.slice(0, 7) ? "" : " out"}${d === today ? " today" : ""}${d === day ? " sel" : ""}${count ? " fp-mark" : ""}`}>{Number(d.slice(8))}</button>;
                })}
              </div>
            ))}
          </div>
        </div>
        <ul className="fp-list" aria-live="polite">
          {list.map((m, i) => (
            <li key={m.date + m.title + i}>
              <span className="fp-day"><b>{Number(m.date.slice(8))}</b><small>{month(m.date)}</small></span>
              <div className="fp-grow">{on.length ? null : <small>{t("next")}</small>}<b>{m.title}</b><small>{m.note ? <><bdi>{m.note}</bdi> · </> : null}{due(m.date)}</small></div>
            </li>
          ))}
          {list.length ? null : <li className="fp-empty">{t("empty")}</li>}
        </ul>
      </div>
    </Card>
  );
}
