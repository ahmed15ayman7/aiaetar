import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { DataTable } from "@/components/data-table";
import { Card, PageHead, Pagination, StatusBadge } from "@/components/ui";
import { day, pageHref, pageNumber } from "@/lib/format";
import { backendGet } from "@/lib/server/backend";
import { currentUser } from "@/lib/server/current-user";

type Report = { id: string; name: string; organization?: string | null; triedValue?: string | null; hasFile: boolean; status: string; createdAt: string };
type Paged<T> = { items: T[]; pageIndex: number; totalPages: number; totalItems: number };

const PATH = "/reports/verification-reports";
const STATUSES = ["New", "Reviewed"];

// The reports sent from the public verification page ("this certificate looks wrong"), filtered by whether someone
// has looked yet. Opening one goes to the quality screen, where it is read and closed.
export default async function VerificationReportsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const me = await currentUser();
  if (!me.permissions.includes("reports.view") || !me.permissions.includes("quality.view")) notFound();
  const params = await searchParams;
  const status = STATUSES.includes(params.status ?? "") ? params.status : undefined;
  const page = pageNumber(params.page);
  const [nav, t, quality, list] = await Promise.all([
    getTranslations("nav"),
    getTranslations("reports"),
    getTranslations("quality"),
    backendGet<Paged<Report>>(`verification/reports?pageIndex=${page}&pageSize=25${status ? `&status=${status}` : ""}`),
  ]);
  const data = list.data;
  const tab = (value: string | undefined, label: string) => (
    <Link key={label} href={pageHref(PATH, { status: value }, 1)} aria-current={status === value ? "page" : undefined}
      className={`ai-btn ai-btn-sm ${status === value ? "ai-btn-primary" : "ai-btn-ghost"}`}>{label}</Link>
  );

  return (
    <div className="flex flex-col gap-6">
      <PageHead title={t("reportsTitle")} subtitle={t("reportsSubtitle")} crumbs={[[nav("home"), "/"], [nav("reports"), "/reports"], [t("reportsTitle")]]} />
      <nav aria-label={t("reportsFilter")} className="flex flex-wrap gap-2">
        {tab(undefined, t("allReports"))}
        {STATUSES.map((s) => tab(s, quality(`status.${s}`)))}
      </nav>
      {!list.success || !data ? (
        <Card title={t("reportsTitle")}><p role="alert" className="text-ink-muted">{quality("loadFailed")}</p></Card>
      ) : (
        <DataTable
          tableId={PATH}
          label={t("reportsTitle")}
          title={<h2 className="ai-table-title">{t("reportsTitle")}<span className="ai-table-n ai-mono">{data.totalItems}</span></h2>}
          empty={quality("reportsEmpty")}
          columns={[quality("col.name"), quality("col.organization"), quality("col.tried"), t("attachment"), quality("col.status"), quality("col.at")]}
          rows={data.items.map((r) => ({
            id: r.id,
            actions: [{ kind: "open", href: `/quality?report=${r.id}` }],
            texts: [r.name, r.organization ?? "", r.triedValue ?? "", r.hasFile ? t("yes") : "", quality(`status.${r.status}`), day(r.createdAt)],
            cells: [
              <Link key="n" href={`/quality?report=${r.id}`} className="font-semibold text-ink hover:underline"><bdi>{r.name}</bdi></Link>,
              <span key="o" className="text-ink-muted">{r.organization ?? "—"}</span>,
              <bdi key="v" className="ai-mono block max-w-[14rem] truncate" dir="ltr" title={r.triedValue ?? undefined}>{r.triedValue ?? "—"}</bdi>,
              <span key="f" className="text-ink-muted">{r.hasFile ? t("yes") : "—"}</span>,
              <StatusBadge key="s" status={r.status} label={quality(`status.${r.status}`)} />,
              <bdi key="d" className="whitespace-nowrap font-mono text-[13px]">{day(r.createdAt)}</bdi>,
            ],
          }))}
          foot={
            <Pagination
              pageIndex={data.pageIndex}
              totalPages={data.totalPages}
              totalItems={data.totalItems}
              label={t("page", { page: data.pageIndex, pages: data.totalPages, total: data.totalItems })}
              prev={t("prev")}
              next={t("next")}
              hrefFor={(n) => pageHref(PATH, { status }, n)}
            />
          }
        />
      )}
    </div>
  );
}
