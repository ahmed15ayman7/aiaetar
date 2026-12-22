import { ShieldAlert } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { Register } from "@/components/register";
import { StatusBadge, buttonClass } from "@/components/ui";
import { day } from "@/lib/format";
import { findingClasses, findingStatuses, type Finding } from "@/lib/quality";
import { currentUser } from "@/lib/server/current-user";

export default async function FindingsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const me = await currentUser();
  if (!me.permissions.includes("quality.view")) notFound();
  const canManage = me.permissions.includes("quality.manage");
  const [t, nav, f] = await Promise.all([getTranslations("findings"), getTranslations("nav"), searchParams]);
  return (
    <Register<Finding>
      path="/findings"
      endpoint="findings"
      title={nav("findings")}
      subtitle={t("subtitle")}
      searchLabel={t("search")}
      filters={f}
      toQuery={(x) => ({ ...(x.q ? { search: x.q } : {}), ...(x.status ? { status: x.status } : {}), ...(x.class ? { class: x.class } : {}) })}
      chips={[
        { param: "status", label: t("statusLabel"), options: findingStatuses.map((s) => ({ value: s, label: t(`status.${s}`) })) },
        { param: "class", label: t("classLabel"), options: findingClasses.map((s) => ({ value: s, label: t(`class.${s}`) })) },
      ]}
      emptyText={t("empty")}
      rowKey={(r) => r.id}
      lead={1}
      actions={canManage ? <Link href="/findings/new" className={buttonClass("primary")}><ShieldAlert className="ai-icon" aria-hidden />{t("new")}</Link> : null}
      rowActions={(r) => [{ kind: "open", href: `/findings/${r.id}` }]}
      columns={[
        { label: t("number"), cell: (r) => <span className="ai-mono" dir="ltr">{r.number}</span> },
        { label: t("facility"), cell: (r) => <Link href={`/findings/${r.id}`} className="font-semibold text-ink">{r.facilityName}</Link> },
        { label: t("classLabel"), cell: (r) => <StatusBadge status={r.class} label={t(`class.${r.class}`)} /> },
        { label: t("evidence"), cell: (r) => <span className="line-clamp-2">{r.evidence}</span> },
        { label: t("responsible"), cell: (r) => r.responsible },
        { label: t("dueOn"), cell: (r) => <span className={`ai-mono${r.overdue ? " text-revoked" : ""}`}>{day(r.dueOn)}{r.overdue ? ` · ${t("overdue")}` : ""}</span> },
        { label: t("statusLabel"), cell: (r) => <StatusBadge status={r.status} label={t(`status.${r.status}`)} /> },
      ]}
    />
  );
}
