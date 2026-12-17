import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { Register } from "@/components/register";
import { StatusBadge, buttonClass } from "@/components/ui";
import { currentUser } from "@/lib/server/current-user";

type Row = { id: string; fullName: string; idDocumentType: string; idNumberMasked: string; nationality: string; phoneMasked?: string | null; email?: string | null; roles: string[]; isComplete: boolean };

// The people the institute trains and certifies. ID numbers and phones arrive masked; revealing them is an audited call.
export default async function IndividualsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const me = await currentUser();
  if (!me.permissions.includes("people.view")) notFound();
  const [t, nav, f] = await Promise.all([getTranslations("individuals"), getTranslations("nav"), searchParams]);
  return (
    <Register<Row>
      path="/individuals"
      endpoint="people"
      title={nav("individuals")}
      subtitle={t("subtitle")}
      actions={me.permissions.includes("people.manage") ? <Link href="/individuals/new" className={buttonClass("navy")}>{t("newPerson")}</Link> : undefined}
      searchLabel={t("search")}
      filters={f}
      toQuery={(x) => ({ ...(x.q ? { search: x.q } : {}), ...(x.complete === "incomplete" ? { incompleteOnly: "true" } : {}) })}
      chips={[{ param: "complete", label: t("completeFilter"), options: [{ value: "incomplete", label: t("incomplete") }] }]}
      emptyText={t("empty")}
      rowKey={(r) => r.id}
      rowActions={(r) => [
        { kind: "open", href: `/individuals/${r.id}` },
        ...(me.permissions.includes("people.manage") && me.permissions.includes("people.view-sensitive") ? [{ kind: "edit", href: `/individuals/${r.id}/edit` } as const] : []),
        ...(me.permissions.includes("people.manage") ? [{ kind: "delete", path: `people/${r.id}` } as const] : []),
      ]}
      columns={[
        { label: t("name"), cell: (r) => <Link href={`/individuals/${r.id}`} className="font-semibold text-ink">{r.fullName}</Link> },
        { label: t("idNumber"), cell: (r) => <span className="font-mono" dir="ltr">{r.idNumberMasked}</span> },
        { label: t("nationality"), cell: (r) => r.nationality },
        { label: t("phone"), cell: (r) => <span className="font-mono" dir="ltr">{r.phoneMasked ?? "—"}</span> },
        { label: t("email"), cell: (r) => <bdi>{r.email ?? "—"}</bdi> },
        { label: t("roles"), cell: (r) => (r.roles.length ? r.roles.join(", ") : "—") },
        { label: t("complete"), cell: (r) => <StatusBadge status={r.isComplete ? "Active" : "Pending"} label={t(r.isComplete ? "completeYes" : "completeNo")} /> },
      ]}
    />
  );
}
