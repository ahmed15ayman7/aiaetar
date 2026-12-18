import { Award, Ban, ChevronLeft, CircleCheck, Eye, QrCode, Stamp, Upload } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { getLocale, getTranslations } from "next-intl/server";

import { Donut, Spark, TrendChart } from "@/components/charts";
import { buttonClass } from "@/components/ui";
import { visibleSections } from "@/lib/navigation";
import { backendGet } from "@/lib/server/backend";
import { currentUser } from "@/lib/server/current-user";
import { waitingFor } from "@/lib/server/waiting";
import { titled } from "@/lib/metadata";

export const generateMetadata = titled("nav", "home");

type Stats = { byStatus: Record<string, number>; issuedThisYear: number[]; issuedLastYear: number[]; issuedToday: number; verificationsThisMonth: number };

// The prototype's home: the navy hero card, the KPI cards, monthly issuing, the approval queue and the status breakdown,
// then the sections. Every number comes from the backend (certificates/stats and the approval queues).
export default async function HomePage() {
  const me = await currentUser();
  const can = (p: string) => me.permissions.includes(p);
  const [t, nav, issue, bulk, locale, waiting, statsResult] = await Promise.all([
    getTranslations("home"),
    getTranslations("nav"),
    getTranslations("issue"),
    getTranslations("bulkIssue"),
    getLocale(),
    waitingFor(),
    can("certificates.view") ? backendGet<Stats>("certificates/stats") : null,
  ]);
  const stats = statsResult?.data ?? null;
  const queues = [
    waiting.docs ? { label: t("waitingDocs"), ...waiting.docs } : null,
    waiting.transfers ? { label: t("waitingTransfers"), ...waiting.transfers } : null,
  ].filter((x) => x !== null);
  const waitingTotal = queues.reduce((a, q) => a + q.count, 0);
  const now = new Date();
  const fmt = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(locale === "ar" ? "ar-EG-u-nu-latn" : "en-GB", { ...o, timeZone: "Africa/Cairo" });
  const today = fmt({ weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(now);
  const hour = Number(fmt({ hour: "numeric", hourCycle: "h23" }).format(now));
  const month = Number(fmt({ month: "numeric" }).format(now)) - 1;
  const year = Number(fmt({ year: "numeric" }).format(now));

  const issuedYear = stats ? stats.issuedThisYear.slice(0, month + 1) : [];
  const thisMonth = issuedYear[month] ?? 0;
  const lastMonth = stats ? (month ? stats.issuedThisYear[month - 1] : stats.issuedLastYear[11]) : 0;
  const delta = lastMonth ? Math.round(((thisMonth - lastMonth) / lastMonth) * 100) : null;
  const status = (s: string) => stats?.byStatus[s] ?? 0;

  return (
    <>
      <section className="hero-card">
        <div className="hero-main">
          <span className="hero-eyebrow"><bdi>{today}</bdi>{me.roleDisplayName ? ` · ${me.roleDisplayName}` : ""}</span>
          <h1 className="hero-h">{t(hour < 12 ? "morning" : "evening", { name: me.fullName })}</h1>
          <p className="hero-p">{waitingTotal ? t("waitingIntro", { count: waitingTotal }) : t("nothingWaiting")}</p>
          <div className="hero-actions">
            {queues.length ? <Link href="/approvals" className="hero-btn primary"><Stamp className="ai-icon" aria-hidden />{t("openQueue")}</Link> : null}
            {can("certificates.draft") ? (
              <>
                <Link href="/certificates/new" className={`hero-btn${queues.length ? " glass" : " primary"}`}><Award className="ai-icon" aria-hidden />{issue("open")}</Link>
                <Link href="/certificates/bulk" className="hero-btn glass"><Upload className="ai-icon" aria-hidden />{bulk("title")}</Link>
              </>
            ) : null}
          </div>
        </div>
        {queues.length || stats ? (
          <div className="hero-stats">
            {queues.map((q) => <Link key={q.href} href={q.href} className="hero-stat"><b className="ai-mono">{q.count}</b><span>{q.label}</span></Link>)}
            {stats ? (
              <>
                <Link href="/certificates?status=Issued" className="hero-stat"><b className="ai-mono">{stats.issuedToday}</b><span>{t("issuedToday")}</span></Link>
                <span className="hero-stat" style={{ cursor: "default" }}><b className="ai-mono">{stats.verificationsThisMonth}</b><span>{t("checksMonth")}</span></span>
              </>
            ) : null}
          </div>
        ) : null}
      </section>

      {stats ? (
        <>
          <div className="kpi-grid">
            <Kpi href="/certificates?status=Issued" icon={<Award className="ai-icon" aria-hidden />} tone="gold" label={t("kpi.issued")} value={status("Issued")} delta={delta}
              spark={issuedYear.length > 1 ? <Spark data={issuedYear} last={month} /> : null} foot={t("kpi.issuedFoot", { count: issuedYear.reduce((a, x) => a + x, 0) })} />
            <Kpi href={waiting.docs ? "/approvals" : "/certificates?status=PendingApproval"} icon={<Stamp className="ai-icon" aria-hidden />} label={t("kpi.waiting")}
              value={waiting.docs?.count ?? status("Draft")} foot={t(waiting.docs ? "kpi.waitingFoot" : "kpi.draftFoot")} />
            <Kpi icon={<QrCode className="ai-icon" aria-hidden />} tone="green" label={t("kpi.checks")} value={stats.verificationsThisMonth} foot={t("kpi.checksFoot")} />
            <Kpi href="/certificates?status=Revoked" icon={<Ban className="ai-icon" aria-hidden />} tone="red" label={t("kpi.revoked")} value={status("Revoked")}
              foot={t("kpi.revokedFoot", { count: status("Suspended") })} />
          </div>

          <div className="home-grid">
            <section className="ai-card pro-card wide">
              <div className="pro-h"><div><h2>{t("chart.title")}</h2><p>{t("chart.sub")}</p></div></div>
              <TrendChart label={t("chart.label")} series={[
                { key: "this", label: String(year), cls: "c1", data: stats.issuedThisYear.map((v, i) => (i <= month ? v : null)) },
                { key: "last", label: String(year - 1), cls: "c2", dash: true, data: stats.issuedLastYear },
              ]} />
            </section>

            {waiting.docs ? (
              <section className="ai-card pro-card">
                <div className="pro-h">
                  <div><h2>{nav("approvals")}</h2><p>{t("queueSub")}</p></div>
                  <span className="count-pill">{waiting.docs.count}</span>
                </div>
                {waiting.docs.items.length ? (
                  <div className="queue">
                    {waiting.docs.items.map((d) => (
                      <div key={d.id} className="q-row">
                        <span className="q-type ai-mono">{d.templateCode}</span>
                        <div className="q-main"><b>{d.holderName}</b><span>{d.templateName}{d.serial ? <> · <span className="ai-mono">{d.serial}</span></> : null}</span></div>
                        <div className="q-act">
                          <Link href={`/certificates/${d.id}`} className="icon-btn" aria-label={t("view", { name: d.holderName })}><Eye className="ai-icon" aria-hidden /></Link>
                          <Link href="/approvals" className={buttonClass("primary", "sm")}><Stamp className="ai-icon" aria-hidden />{t("review")}</Link>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="empty"><CircleCheck className="ai-icon" aria-hidden /><span>{t("nothingWaiting")}</span></div>
                )}
                <Link className="card-link" href="/approvals">{t("openQueue")}<ChevronLeft className="ai-icon ltr:-scale-x-100" aria-hidden /></Link>
              </section>
            ) : null}

            <section className="ai-card pro-card">
              <div className="pro-h"><div><h2>{t("donut.title")}</h2><p>{t("donut.sub")}</p></div></div>
              <Donut label={t("donut.title")} unit={t("donut.unit")} parts={[
                { v: status("Issued"), label: t("donut.Issued"), cls: "valid" },
                { v: status("Draft"), label: t("donut.Draft"), cls: "pending" },
                { v: status("Suspended"), label: t("donut.Suspended"), cls: "superseded" },
                { v: status("Revoked"), label: t("donut.Revoked"), cls: "revoked" },
              ]} />
            </section>
          </div>
        </>
      ) : null}

      {/* The prototype's home has no section grid; it stays only for a role with no figures to show. */}
      {stats ? null : (
      <section aria-labelledby="sections" className="stack">
        <h2 id="sections" className="card-h" style={{ margin: 0 }}>{nav("sections")}</h2>
        <div className="grid-3">
          {visibleSections(me.permissions).map(({ id, href, icon: Icon }) => (
            <Link key={id} href={href} className="qa" style={{ textDecoration: "none" }}>
              <span className="ic"><Icon className="ai-icon" aria-hidden /></span>
              <b>{nav(id)}</b>
              <span>{t(`about.${id}`)}</span>
            </Link>
          ))}
        </div>
      </section>
      )}
    </>
  );
}

// The prototype's "Kpi": a card that opens the register behind the number.
function Kpi({ href, icon, tone = "", label, value, delta, spark, foot }: {
  href?: string; icon: ReactNode; tone?: string; label: string; value: number; delta?: number | null; spark?: ReactNode; foot: string;
}) {
  const body = (
    <>
      <div className="kpi-top">
        <span className={`kpi-ic ${tone}`}>{icon}</span>
        <span className="kpi-l">{label}</span>
        {delta != null ? <span className={`delta ${delta >= 0 ? "up" : "down"}`}>{`${delta >= 0 ? "▲" : "▼"} ${Math.abs(delta)}%`}</span> : null}
      </div>
      <div className="kpi-v">{value.toLocaleString("en-US")}</div>
      {spark}
      <div className="kpi-f">{foot}</div>
    </>
  );
  return href ? <Link href={href} className="kpi-card">{body}</Link> : <div className="kpi-card" style={{ cursor: "default" }}>{body}</div>;
}
