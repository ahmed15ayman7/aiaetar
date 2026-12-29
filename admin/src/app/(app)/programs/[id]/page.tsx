import { Banknote, CalendarClock, ChevronDown, Clock, Layers, Pencil, Plus } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { RecordHistory } from "@/components/record-history";
import { Card, PageHead, StatusBadge, buttonClass } from "@/components/ui";
import { backendGet } from "@/lib/server/backend";
import { currentUser } from "@/lib/server/current-user";
import { RegistrationLink } from "../../registrations/registration-link";
import type { PageDetails } from "../../registrations/types";
import type { Module } from "../program-form";
import { CohortForm } from "./cohort-form";
import { PromoteButton } from "@/components/promote-button";
import { inTestEnvironment } from "@/lib/server/environment";
import { DeleteButton } from "@/components/delete-button";

type Details = {
  id: string; code: string; displayTitle: string; title: string; titleAr?: string | null; description?: string | null; descriptionAr?: string | null;
  category: string; status: string; hours: number | null; validityMonths?: number | null; fee: number; modules: (Module & { order: number })[];
};
type Cohort = { id: string; code: string; type: string; status: string; startDate: string; endDate: string; location?: string | null; fee: number; capacity?: number | null; enrolledCount: number; facilityName?: string | null };

const BADGE: Record<string, string> = { Published: "Active", Draft: "Draft", Archived: "Inactive" };

// One programme (prototype ProgramPage): the hero with its facts, the modules in order, its cohorts and history.
export default async function ProgramPage({ params }: { params: Promise<{ id: string }> }) {
  const me = await currentUser();
  if (!me.permissions.includes("programs.manage")) notFound();

  const { id } = await params;
  const [t, tr, nav, result, cohorts, registration, inTest, facilities] = await Promise.all([
    getTranslations("programs"),
    getTranslations("registrations"),
    getTranslations("nav"),
    backendGet<Details>(`programs/${id}`),
    backendGet<{ items: Cohort[] }>(`cohorts?programId=${id}&pageSize=50`),
    backendGet<PageDetails>(`registration-pages/${id}`),
    inTestEnvironment(),
    // shortcut: the first 100 active facilities, a search box when the register outgrows them.
    backendGet<{ items: { id: string; name: string }[] }>("facilities?isActive=true&pageSize=100"),
  ]);
  if (!result.success || !result.data) notFound();
  const p = result.data;
  const reg = registration.data;
  const other = p.titleAr && p.titleAr !== p.displayTitle ? p.titleAr : p.title !== p.displayTitle ? p.title : null;
  const description = p.displayTitle === p.title ? p.description || p.descriptionAr : p.descriptionAr || p.description;
  const contentHours = p.modules.reduce((a, m) => a + m.hours, 0);

  return (
    <>
      <PageHead title={p.displayTitle} sub={<span className="ai-mono" dir="ltr">{p.code}</span>} crumbs={[[nav("home"), "/"], [nav("programs"), "/programs"], [p.displayTitle]]}>
        <Link href={`/programs/${p.id}/edit`} className={buttonClass("navy")}><Pencil size={16} aria-hidden />{t("editTitle")}</Link>
        {inTest ? <PromoteButton kind="programs" id={p.id} /> : null}
        <DeleteButton path={`programs/${p.id}`} back="/programs" />
      </PageHead>

      <section className="prog-hero enter" style={{ gridTemplateColumns: "minmax(0, 1fr)" }}>
        <div className="prog-hero-b">
          <div className="ai-row">
            <StatusBadge status={BADGE[p.status] ?? "Draft"} label={t(`statuses.${p.status}`)} />
            <span className="prog-chip">{t(`categories.${p.category}`)}</span>
          </div>
          <h2>{p.displayTitle}</h2>
          {other ? <p className="prog-en">{other}</p> : null}
          <p className="prog-desc">{description || t("noDescription")}</p>
          <div className="prog-facts">
            {p.hours != null ? <span><Clock className="ai-icon" aria-hidden />{t("hoursFact", { n: p.hours })}</span> : null}
            <span><Layers className="ai-icon" aria-hidden />{t("modulesFact", { n: p.modules.length })}</span>
            <span><CalendarClock className="ai-icon" aria-hidden />{p.validityMonths ? t("validityFact", { n: p.validityMonths }) : t("noExpiry")}</span>
            <span><Banknote className="ai-icon" aria-hidden />{p.fee.toLocaleString("en-US")} {t("egp")}</span>
          </div>
        </div>
      </section>

      <div className="grid-2">
        <div className="stack">
          <Card title={t("modules")} extra={<span className="small muted">{t("contentHours", { n: contentHours, total: p.hours ?? "—" })}</span>}>
            {p.modules.length ? (
              <div className="cur">
                {p.modules.map((m) => (
                  <details key={m.order} className="cur-unit">
                    <summary className="cur-uh">
                      <span className="cur-n ai-mono">{m.order}</span>
                      <span className="cur-ut"><b>{(p.displayTitle === p.title ? m.title : m.titleAr) || m.title}</b><small>{t("hoursFact", { n: m.hours })}</small></span>
                      <ChevronDown className="ai-icon cur-chev" aria-hidden />
                    </summary>
                    <p className="small" style={{ margin: 0, padding: "0 14px 14px", whiteSpace: "pre-line" }}>
                      {(p.displayTitle === p.title ? m.objectives : m.objectivesAr) || m.objectives || m.objectivesAr || t("noObjectives")}
                    </p>
                  </details>
                ))}
              </div>
            ) : (
              <p className="muted small" style={{ margin: 0 }}>{t("noModules")}</p>
            )}
          </Card>
          <Card title={t("cohorts")} extra={<span className="count-pill">{cohorts.data?.items.length ?? 0}</span>}>
            {cohorts.data?.items.length ? (
              <div className="ai-table-scroll">
                <table className="w-full">
                  <thead><tr>{[t("cohort"), t("cohortType"), t("dates"), t("enrolled"), t("statusCol")].map((h) => <th key={h} scope="col">{h}</th>)}<th className="ai-th-icon"><span className="sr-only">{t("cohortActions")}</span></th></tr></thead>
                  <tbody>
                    {cohorts.data.items.map((c) => (
                      <tr key={c.id}>
                        <td><b className="ai-mono" dir="ltr">{c.code}</b>{c.location || c.facilityName ? <div className="small muted">{c.facilityName ?? c.location}</div> : null}</td>
                        <td>{t(`cohortTypes.${c.type}`)}</td>
                        <td className="ai-mono small">{c.startDate} → {c.endDate}</td>
                        <td className="ai-mono">{c.enrolledCount}{c.capacity ? ` / ${c.capacity}` : ""}</td>
                        <td>{t(`cohortStatuses.${c.status}`)}</td>
                        <td className="ai-td-icon">{inTest ? <PromoteButton kind="cohorts" id={c.id} size="sm" /> : null}<DeleteButton path={`cohorts/${c.id}`} size="sm" /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="muted small" style={{ margin: 0 }}>{t("noCohorts")}</p>
            )}
            <div style={{ marginTop: 12 }}><CohortForm programId={p.id} facilities={facilities.data?.items ?? []} /></div>
          </Card>
        </div>
        <div className="stack">
          <Card title={t("registration")} extra={reg?.exists ? <StatusBadge status={reg.isOpen ? "Active" : "Inactive"} label={tr(reg.isOpen ? "open" : "closed")} /> : null}>
            {!reg ? (
              <p className="muted small" style={{ margin: 0 }}>{tr("loadFailed")}</p>
            ) : reg.exists ? (
              <div className="flex flex-col gap-4">
                {inTest ? <p className="muted small" style={{ margin: 0 }}>{tr("testNote")}</p> : null}
                <RegistrationLink url={reg.url + reg.slug} slug={reg.slug} />
                <div className="ai-row" style={{ flexWrap: "wrap" }}>
                  <Link href={`/registrations/${p.id}`} className={buttonClass("outline")}>{tr("requests")}</Link>
                  <Link href={`/registrations/${p.id}/setup`} className={buttonClass("outline")}>{tr("setup")}</Link>
                </div>
              </div>
            ) : (
              <>
                <p className="muted small" style={{ margin: "0 0 12px" }}>{t("noRegistration")}</p>
                <Link href={`/registrations/${p.id}/setup`} className={buttonClass("primary")}><Plus size={16} aria-hidden />{t("addRegistration")}</Link>
              </>
            )}
          </Card>
          {me.permissions.includes("audit.view") ? <RecordHistory entity="Program" id={p.id} /> : null}
        </div>
      </div>
    </>
  );
}
