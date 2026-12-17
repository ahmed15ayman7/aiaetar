import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { Register } from "@/components/register";
import { StatusBadge, buttonClass } from "@/components/ui";
import { currentUser } from "@/lib/server/current-user";

// Hours is null when the catalogue has no figure for the program: the site shows no duration, and so does this list.
type Row = { id: string; code: string; title: string; category: string; status: string; hours: number | null; validityMonths?: number | null; fee: number };

export default async function ProgramsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const me = await currentUser();
  if (!me.permissions.includes("programs.manage")) notFound();
  const [t, nav, f] = await Promise.all([getTranslations("programs"), getTranslations("nav"), searchParams]);
  return (
    <Register<Row>
      path="/programs"
      endpoint="programs"
      title={nav("programs")}
      subtitle={t("subtitle")}
      actions={<Link href="/programs/new" className={buttonClass("primary")}>{t("add")}</Link>}
      searchLabel={t("search")}
      filters={f}
      toQuery={(x) => ({ ...(x.q ? { search: x.q } : {}), ...(x.status ? { status: x.status } : {}) })}
      chips={[{ param: "status", label: t("statusFilter"), options: ["Draft", "Published", "Archived"].map((s) => ({ value: s, label: t.has(`status.${s}`) ? t(`status.${s}`) : s })) }]}
      emptyText={t("empty")}
      rowKey={(r) => r.id}
      lead={1}
      rowActions={(r) => [
        { kind: "open", href: `/programs/${r.id}` },
        { kind: "edit", href: `/programs/${r.id}/edit` },
        { kind: "delete", path: `programs/${r.id}` },
      ]}
      columns={[
        { label: t("code"), cell: (r) => <span className="font-mono" dir="ltr">{r.code}</span> },
        { label: t("title"), cell: (r) => <Link href={`/programs/${r.id}`} className="font-semibold text-ink">{r.title}</Link> },
        { label: t("category"), cell: (r) => r.category },
        { label: t("hours"), cell: (r) => (r.hours ?? "—") },
        { label: t("validity"), cell: (r) => (r.validityMonths ? t("months", { n: r.validityMonths }) : "—") },
        { label: t("fee"), cell: (r) => <bdi>{r.fee.toLocaleString("en-US")}</bdi> },
        { label: t("statusCol"), cell: (r) => <StatusBadge status={r.status === "Published" ? "Active" : r.status} label={t.has(`status.${r.status}`) ? t(`status.${r.status}`) : r.status} /> },
      ]}
    />
  );
}
