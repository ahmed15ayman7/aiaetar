import { Award, BookOpen, Upload, Users, Wallet } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { ChartTips } from "@/components/chart-tips";
import { TrendChart } from "@/components/charts";
import { ChartCard, Empty, Funnel, Progress, UpcomingList } from "@/components/department-charts";
import { Kpi } from "@/components/kpi";
import { QuickActions } from "@/components/quick-actions";
import { Alert, PageHead, StatusBadge, buttonClass } from "@/components/ui";
import { day } from "@/lib/format";
import { titled } from "@/lib/metadata";
import type { TrainingDepartment } from "@/lib/quality";
import { backendGet } from "@/lib/server/backend";
import { currentUser } from "@/lib/server/current-user";

export const generateMetadata = titled("nav", "departmentTraining");

export default async function TrainingDepartmentPage() {
  const me = await currentUser();
  const can = (p: string) => me.permissions.includes(p);
  if (!can("people.view")) notFound();
  const [t, all, nav, quick, register, result] = await Promise.all([
    getTranslations("departments.training"), getTranslations("departments"), getTranslations("nav"), getTranslations("quickActions"),
    getTranslations("register"), backendGet<TrainingDepartment>("departments/training"),
  ]);
  const d = result.data;
  const now = new Date();
  const month = now.getMonth(), year = now.getFullYear();
  const top = Math.max(1, ...(d?.programs.map((p) => p.certificates) ?? []));
  const j = d?.journey;
  // Each open task leads to the screen that finishes it, for whoever may do that.
  const taskHref = (kind: string) =>
    kind === "ConfirmTransfer" ? (can("payments.confirm") ? "/approvals?tab=pay" : null) : can("certificates.draft") ? "/certificates/new" : null;

  return (
    <>
      <PageHead title={t("title")} sub={t("sub")} crumbs={[[nav("home"), "/"], [t("title")]]}
        actions={can("certificates.draft") ? (
          <>
            <Link href="/certificates/bulk" className={buttonClass("outline")}><Upload className="ai-icon" aria-hidden />{quick("bulk.title")}</Link>
            <Link href="/certificates/new" className={buttonClass("primary")}><Award className="ai-icon" aria-hidden />{quick("certificate.title")}</Link>
          </>
        ) : null} />
      {!d || !j ? <Alert>{register("loadFailed")}</Alert> : (
        <ChartTips>
          <div className="kpi-grid">
            <Kpi href="/individuals" icon={<Users className="ai-icon" aria-hidden />} label={t("kpi.active")} value={d.activeTrainees} foot={t("kpi.activeFoot", { count: d.runningCohorts })} />
            <Kpi href={can("certificates.view") ? "/certificates?status=Issued" : undefined} icon={<Award className="ai-icon" aria-hidden />} tone="gold" label={t("kpi.certificates")} value={d.certificatesThisYear} foot={t("kpi.certificatesFoot")} />
            <Kpi icon={<BookOpen className="ai-icon" aria-hidden />} tone="green" label={t("kpi.completion")}
              value={d.finishedTrainees ? `${Math.round((d.completedTrainees / d.finishedTrainees) * 100)}%` : "—"} foot={t("kpi.completionFoot", { done: d.completedTrainees, total: d.finishedTrainees })} />
            <Kpi href="/payments?status=ReceiptSubmitted" icon={<Wallet className="ai-icon" aria-hidden />} tone="red" label={t("kpi.transfers")} value={d.pendingTransfers} foot={t("kpi.transfersFoot")} />
          </div>
          <QuickActions ids={["certificate", "cohort", "trainee", "program", "bulk", "transfers"]} permissions={me.permissions} sub={t("quickSub")} />
          <div className="home-grid" style={{ alignItems: "stretch" }}>
            <ChartCard wide title={t("months.title")} sub={t("months.sub")}>
              <TrendChart label={t("months.title")} series={[
                { key: "this", label: String(year), cls: "c1", data: d.registeredThisYear.map((v, i) => (i <= month ? v : null)) },
                { key: "last", label: String(year - 1), cls: "c2", dash: true, data: d.registeredLastYear },
              ]} />
            </ChartCard>
            <ChartCard title={t("journey.title")} sub={t("journey.sub")} link={[t("journey.link"), "/payments?status=Unpaid"]}>
              <Funnel steps={[[t("journey.registered"), j.registered], [t("journey.paid"), j.paid], [t("journey.completed"), j.completed], [t("journey.certified"), j.certified]]} />
            </ChartCard>
            <ChartCard title={t("cohorts.title")} sub={t("cohorts.sub")}>
              {d.cohorts.length ? <Progress rows={d.cohorts.map((c) => ({ id: c.id, title: c.program, value: `${c.seats}/${c.capacity}`, share: c.seats / c.capacity, code: c.code, note: t("cohorts.starts", { date: day(c.startDate) }) }))} /> : <Empty>{t("cohorts.empty")}</Empty>}
            </ChartCard>
            <ChartCard title={t("programs.title")} sub={t("programs.sub", { year })}>
              {d.programs.length ? <Progress rows={d.programs.map((p) => ({ id: p.programId, title: p.title, value: String(p.certificates), share: p.certificates / top, code: p.code, note: "", href: can("programs.manage") ? `/programs/${p.programId}` : undefined }))} /> : <Empty>{t("programs.empty")}</Empty>}
            </ChartCard>
            <ChartCard title={all("upcomingTitle")} sub={t("upcomingSub")}><UpcomingList rows={d.upcoming} /></ChartCard>
          </div>
          <section className="ai-table" aria-label={t("tasks.title")}>
            <div className="ai-table-bar"><h2 className="ai-table-title">{t("tasks.title")}<span className="ai-table-n ai-mono">{d.tasks.length}</span></h2></div>
            {d.tasks.length ? (
              <div className="ai-table-scroll">
                <table>
                  <thead><tr>{["person", "program", "needed", "since"].map((k) => <th key={k} scope="col">{t(`tasks.${k}`)}</th>)}<th><span className="sr-only">{t("tasks.open")}</span></th></tr></thead>
                  <tbody>
                    {d.tasks.map((x) => {
                      const href = taskHref(x.kind);
                      return (
                        <tr key={`${x.kind}${x.enrollmentId}`}>
                          <td><b>{x.personName}</b></td>
                          <td>{x.program}</td>
                          <td><StatusBadge status={x.kind === "ConfirmTransfer" ? "Pending" : "Draft"} label={t(`tasks.kind.${x.kind}`)} /></td>
                          <td className="ai-mono">{day(x.since)}</td>
                          <td>{href ? <Link href={href} className={buttonClass("outline", "sm")}>{t("tasks.open")}</Link> : null}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : <p className="ai-table-empty">{t("tasks.empty")}</p>}
          </section>
        </ChartTips>
      )}
    </>
  );
}
