import { BadgeCheck, Building2, ClipboardCheck, ShieldAlert } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { ChartTips } from "@/components/chart-tips";
import { Columns, Donut, Spark } from "@/components/charts";
import { ChartCard, Empty, GateMatrix, ResultBars, UpcomingList } from "@/components/department-charts";
import { Kpi } from "@/components/kpi";
import { QuickActions } from "@/components/quick-actions";
import { Alert, PageHead, StatusBadge, buttonClass } from "@/components/ui";
import { titled } from "@/lib/metadata";
import { findingClasses, type QualityDepartment } from "@/lib/quality";
import { backendGet } from "@/lib/server/backend";
import { currentUser } from "@/lib/server/current-user";

export const generateMetadata = titled("nav", "departmentQuality");

const classTone = { Major: "revoked", Minor: "superseded", Observation: "pending", Opportunity: "valid" };

export default async function QualityDepartmentPage() {
  const me = await currentUser();
  if (!me.permissions.includes("quality.view")) notFound();
  const [t, all, a, f, nav, register, result] = await Promise.all([
    getTranslations("departments.quality"), getTranslations("departments"), getTranslations("assessments"), getTranslations("findings"),
    getTranslations("nav"), getTranslations("register"), backendGet<QualityDepartment>("departments/quality"),
  ]);
  const d = result.data;
  const month = new Date().getMonth();

  return (
    <>
      <PageHead title={t("title")} sub={t("sub")} crumbs={[[nav("home"), "/"], [t("title")]]}
        actions={me.permissions.includes("quality.manage") ? <Link href="/assessments/new" className={buttonClass("primary")}><ClipboardCheck className="ai-icon" aria-hidden />{a("new")}</Link> : null} />
      {!d ? <Alert>{register("loadFailed")}</Alert> : (
        <ChartTips>
          <div className="kpi-grid">
            <Kpi href="/facilities" icon={<Building2 className="ai-icon" aria-hidden />} label={t("kpi.qualified")} value={d.qualifiedFacilities} foot={t("kpi.qualifiedFoot")} />
            <Kpi href="/assessments" icon={<ClipboardCheck className="ai-icon" aria-hidden />} tone="gold" label={t("kpi.assessments")} value={d.assessmentsThisYear}
              spark={month ? <Spark data={d.assessmentsByMonth.slice(0, month + 1)} last={month} /> : null} foot={t("kpi.assessmentsFoot", { count: d.openAssessments })} />
            <Kpi href="/findings?status=Open" icon={<ShieldAlert className="ai-icon" aria-hidden />} tone="red" label={t("kpi.findings")} value={d.openNonconformities} foot={t("kpi.findingsFoot", { count: d.openMajor })} />
            <Kpi href="/badges?status=Issued" icon={<BadgeCheck className="ai-icon" aria-hidden />} tone="green" label={t("kpi.badges")} value={d.activeBadges} foot={t("kpi.badgesFoot", { count: d.badgesExpiringSoon })} />
          </div>
          <QuickActions ids={["assessment", "finding", "badge", "facility", "visit", "document"]} permissions={me.permissions} sub={t("quickSub")} />
          <div className="home-grid" style={{ alignItems: "stretch" }}>
            <ChartCard wide title={t("gates.title")} sub={t("gates.sub")} link={[t("allAssessments"), "/assessments"]}>
              {d.latest.length ? <GateMatrix rows={d.latest} /> : <Empty>{a("empty")}</Empty>}
            </ChartCard>
            <ChartCard title={t("months.title")} sub={t("months.sub")}>
              <Columns label={t("months.title")} names={[t("months.opened"), t("months.closed")]} data={d.findingsByMonth.map((m) => ({ month: m.month, a: m.opened, b: m.closed }))} />
            </ChartCard>
            <ChartCard title={t("classes.title")} sub={t("classes.sub")}>
              <Donut label={t("classes.title")} unit={t("classes.unit")} parts={findingClasses.map((c) => ({ v: d.openByClass[c] ?? 0, label: f(`class.${c}`), cls: classTone[c] }))} />
            </ChartCard>
            <ChartCard title={t("groups.title")} sub={t("groups.sub")}><ResultBars groups={d.groups} /></ChartCard>
            <ChartCard title={all("upcomingTitle")} sub={t("upcomingSub")}><UpcomingList rows={d.upcoming} /></ChartCard>
          </div>
          <section className="ai-table" aria-label={t("latest")}>
            <div className="ai-table-bar"><h2 className="ai-table-title">{t("latest")}</h2><Link className="card-link" href="/assessments">{t("allAssessments")}</Link></div>
            <div className="ai-table-scroll">
              <table>
                <thead><tr>{["number", "facility", "leadAuditor", "reviewed", "criticalOpen", "verdictLabel"].map((k) => <th key={k} scope="col">{a(k)}</th>)}</tr></thead>
                <tbody>
                  {d.latest.map((r) => (
                    <tr key={r.id}>
                      <td className="ai-mono">{r.number}</td>
                      <td><Link href={`/assessments/${r.id}`}><b>{r.facilityName}</b></Link></td>
                      <td>{r.leadAuditor}</td>
                      <td className="ai-mono"><bdi dir="ltr">{r.score.total - r.score.unreviewed}/{r.score.total}</bdi></td>
                      <td className="ai-mono">{r.score.criticalOpen}</td>
                      <td><StatusBadge status={r.score.verdict} label={a(`verdict.${r.score.verdict}`)} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </ChartTips>
      )}
    </>
  );
}
