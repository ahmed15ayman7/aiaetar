import { ChevronLeft, GraduationCap, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";

import { StackRow } from "@/components/department-charts";
import { actions, allowed, type ActionId } from "@/components/quick-actions";
import { Key } from "@/components/result-key";
import { buttonClass } from "@/components/ui";
import type { QualityDepartment, TrainingDepartment } from "@/lib/quality";
import { backendGet } from "@/lib/server/backend";

// The two departments on the home page: three numbers, one bar and the department's own shortcuts. Each one shows to
// whoever can open its page.
export async function DepartmentCards({ permissions }: { permissions: string[] }) {
  const [t, a, quality, training] = await Promise.all([
    getTranslations("departments"),
    getTranslations("assessments"),
    permissions.includes("quality.view") ? backendGet<QualityDepartment>("departments/quality") : null,
    permissions.includes("people.view") ? backendGet<TrainingDepartment>("departments/training") : null,
  ]);
  const q = quality?.data, tr = training?.data;
  if (!q && !tr) return null;
  const sum = (k: "met" | "partial" | "unmet") => q!.groups.reduce((n, g) => n + g[k], 0);
  const seats = tr?.cohorts.reduce((n, c) => n + c.seats, 0) ?? 0;
  const capacity = tr?.cohorts.reduce((n, c) => n + c.capacity, 0) ?? 0;
  const share = (v: number, total: number) => (total ? `${Math.round((v / total) * 100)}%` : "—");

  return (
    <div className="home-grid">
      {q ? (
        <DepartmentCard id="quality" icon={<ShieldCheck className="ai-icon" aria-hidden />} permissions={permissions} ids={["assessment", "finding", "badge"]}
          numbers={[[q.qualifiedFacilities, t("quality.qualified")], [q.openAssessments, t("quality.open")], [q.openNonconformities, t("quality.nonconformities")]]}>
          <StackRow label={t("quality.answers")} right={share(sum("met"), sum("met") + sum("partial") + sum("unmet"))} parts={[
            { cls: "fill-met", v: sum("met"), label: a("result.Met") }, { cls: "fill-partial", v: sum("partial"), label: a("result.Partial") }, { cls: "fill-unmet", v: sum("unmet"), label: a("result.Unmet") },
          ]} />
          <Key items={[["fill-met", a("result.Met")], ["fill-partial", a("result.Partial")], ["fill-unmet", a("result.Unmet")]]} />
        </DepartmentCard>
      ) : null}
      {tr ? (
        <DepartmentCard id="training" gold icon={<GraduationCap className="ai-icon" aria-hidden />} permissions={permissions} ids={["certificate", "cohort", "trainee"]}
          numbers={[[tr.activeTrainees, t("training.active")], [tr.runningCohorts, t("training.running")], [tr.pendingTransfers, t("training.transfers")]]}>
          <StackRow label={t("training.seats")} right={share(seats, capacity)} parts={[
            { cls: "fill-partial", v: seats, label: t("training.taken") }, { cls: "fill-rest", v: Math.max(0, capacity - seats), label: t("training.free") },
          ]} />
          <Key items={[["fill-partial", t("training.taken")], ["fill-rest", t("training.free")]]} />
        </DepartmentCard>
      ) : null}
    </div>
  );
}

async function DepartmentCard({ id, icon, gold, numbers, ids, permissions, children }: {
  id: "quality" | "training"; icon: ReactNode; gold?: boolean; numbers: [number, string][]; ids: ActionId[]; permissions: string[]; children: ReactNode;
}) {
  const [t, quick] = await Promise.all([getTranslations(`departments.${id}`), getTranslations("quickActions")]);
  const all = await getTranslations("departments");
  return (
    <section className="ai-card pro-card dept-card">
      <div className="dept-h">
        <span className={`kpi-ic${gold ? " gold" : ""}`}>{icon}</span>
        <div><h2>{t("title")}</h2><p>{t("short")}</p></div>
        <Link className="card-link" href={`/departments/${id}`}>{all("open")}<ChevronLeft className="ai-icon ltr:-scale-x-100" aria-hidden /></Link>
      </div>
      <div className="dept-nums">{numbers.map(([v, label]) => <div key={label}><b>{v.toLocaleString("en-US")}</b><span>{label}</span></div>)}</div>
      <div className="stack-rows">{children}</div>
      <div className="ai-row">
        {allowed(ids, permissions).map((x, i) => {
          const { href, icon: Icon } = actions[x];
          return <Link key={x} href={href} className={buttonClass(i ? "outline" : "primary", "sm")}><Icon className="ai-icon" aria-hidden />{quick(`${x}.title`)}</Link>;
        })}
      </div>
    </section>
  );
}
