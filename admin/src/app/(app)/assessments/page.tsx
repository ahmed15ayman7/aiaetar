import { ClipboardCheck } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { Register } from "@/components/register";
import { StatusBadge, buttonClass } from "@/components/ui";
import { day } from "@/lib/format";
import { assessmentStatuses, type AssessmentProfile } from "@/lib/quality";
import { currentUser } from "@/lib/server/current-user";

export default async function AssessmentsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const me = await currentUser();
  if (!me.permissions.includes("quality.view")) notFound();
  const canManage = me.permissions.includes("quality.manage");
  const [t, nav, f] = await Promise.all([getTranslations("assessments"), getTranslations("nav"), searchParams]);
  return (
    <Register<AssessmentProfile>
      path="/assessments"
      endpoint="assessments"
      title={nav("assessments")}
      subtitle={t("subtitle")}
      searchLabel={t("search")}
      filters={f}
      toQuery={(x) => ({ ...(x.q ? { search: x.q } : {}), ...(x.status ? { status: x.status } : {}) })}
      chips={[{ param: "status", label: t("statusLabel"), options: assessmentStatuses.map((s) => ({ value: s, label: t(`status.${s}`) })) }]}
      emptyText={t("empty")}
      rowKey={(r) => r.id}
      lead={1}
      actions={canManage ? <Link href="/assessments/new" className={buttonClass("primary")}><ClipboardCheck className="ai-icon" aria-hidden />{t("new")}</Link> : null}
      rowActions={(r) => [
        { kind: "open", href: `/assessments/${r.id}` },
        { kind: "pdf", href: `/api/backend/assessments/${r.id}/report` },
        ...(canManage && r.status === "Draft" ? [{ kind: "delete", path: `assessments/${r.id}` } as const] : []),
      ]}
      columns={[
        { label: t("number"), cell: (r) => <span className="ai-mono" dir="ltr">{r.number}</span> },
        { label: t("facility"), cell: (r) => <Link href={`/assessments/${r.id}`} className="font-semibold text-ink">{r.facilityName}</Link> },
        { label: t("leadAuditor"), cell: (r) => r.leadAuditor },
        { label: t("auditDate"), cell: (r) => <span className="ai-mono">{day(r.auditDate)}</span> },
        { label: t("reviewed"), cell: (r) => <bdi className="ai-mono" dir="ltr">{`${r.score.total - r.score.unreviewed}/${r.score.total}`}</bdi> },
        { label: t("criticalOpen"), cell: (r) => <span className="ai-mono">{r.score.criticalOpen}</span> },
        { label: t("verdictLabel"), cell: (r) => <StatusBadge status={r.score.verdict} label={t(`verdict.${r.score.verdict}`)} /> },
        { label: t("statusLabel"), cell: (r) => <StatusBadge status={r.status} label={t(`status.${r.status}`)} /> },
      ]}
    />
  );
}
