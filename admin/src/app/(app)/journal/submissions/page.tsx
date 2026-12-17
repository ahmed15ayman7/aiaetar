import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { DataTable } from "@/components/data-table";
import { FilterBar } from "@/components/filters";
import { FilterChips, PageHead, Pagination, StatusBadge, buttonClass } from "@/components/ui";
import { dateTime, filterHref, pageHref, pageNumber } from "@/lib/format";
import { backendGet } from "@/lib/server/backend";
import { currentUser } from "@/lib/server/current-user";

type Row = { id: string; trackingNumber: string; fullName: string; email: string; title: string; categoryName?: string | null; status: string; createdAt: string; decidedAt?: string | null; versionCount: number };
type Page = { items: Row[]; pageIndex: number; totalPages: number; totalItems: number };
type Filters = { q?: string; status?: string; page?: string };

const PATH = "/journal/submissions";
const STATUSES = ["Received", "InReview", "Accepted", "RevisionsRequested", "Rejected", "Scheduled", "Published"];

// The writers' queue: every piece sent through the public form, its stage, and the way in to read it and decide.
export default async function SubmissionsPage({ searchParams }: { searchParams: Promise<Filters> }) {
  const me = await currentUser();
  if (!me.permissions.includes("magazine.edit")) notFound();

  const f = await searchParams;
  const query = new URLSearchParams({ pageIndex: String(pageNumber(f.page)), pageSize: "20" });
  if (f.q) query.set("search", f.q);
  if (f.status) query.set("status", f.status);

  const [t, journal, nav, list] = await Promise.all([
    getTranslations("journal.submissions"),
    getTranslations("journal"),
    getTranslations("nav"),
    backendGet<Page>(`magazine/submissions?${query}`),
  ]);
  const page = list.data ?? { items: [], pageIndex: 1, totalPages: 0, totalItems: 0 };

  return (
    <div className="flex flex-col gap-6">
      <PageHead title={t("title")} subtitle={t("subtitle")} actions={<Link href="/journal" className={buttonClass("outline")}>{nav("journal")}</Link>} />

      <FilterChips
        label={journal("statusFilter")}
        options={[
          { label: journal("all"), href: filterHref(PATH, f, { status: undefined }), current: !f.status },
          ...STATUSES.map((s) => ({ label: journal(`status.${s}`), href: filterHref(PATH, f, { status: s }), current: f.status === s })),
        ]}
      />
      <DataTable
        lead={2}
        tableId={PATH}
        label={t("register")}
        title={<h2 className="ai-table-title">{t("register")}<span className="ai-table-n ai-mono">{page.totalItems}</span></h2>}
        tools={
          <FilterBar
            path={PATH}
            initial={{ ...f }}
            carry={["status"]}
            submit={journal("filter")}
            fields={[{ kind: "search", name: "q", label: t("search"), placeholder: t("search") }]}
          />
        }
        empty={t("empty")}
        columns={[t("tracking"), t("writer"), t("titleCol"), journal("category"), t("versions"), t("received"), journal("statusCol")]}
        rows={page.items.map((s) => ({
          id: s.id,
          actions: [{ kind: "open", href: `/journal/submissions/${s.id}` }],
          texts: [s.trackingNumber, `${s.fullName} ${s.email}`, s.title, s.categoryName ?? "", String(s.versionCount), dateTime(s.createdAt), journal(`status.${s.status}`)],
          cells: [
            <span key="n" className="ai-mono" dir="ltr">{s.trackingNumber}</span>,
            <span key="w">
              <b>{s.fullName}</b>
              <br />
              <bdi className="small muted">{s.email}</bdi>
            </span>,
            <Link key="t" href={`/journal/submissions/${s.id}`} className="font-semibold text-accent-ink hover:underline">{s.title}</Link>,
            s.categoryName ?? "—",
            <span key="v" className="ai-mono">{s.versionCount}</span>,
            <span key="r" className="ai-mono">{dateTime(s.createdAt)}</span>,
            <StatusBadge key="s" status={s.status} label={journal(`status.${s.status}`)} />,
          ],
        }))}
        foot={
          <Pagination
            pageIndex={page.pageIndex}
            totalPages={page.totalPages}
            totalItems={page.totalItems}
            label={journal("page", { page: page.pageIndex, pages: page.totalPages, total: page.totalItems })}
            prev={journal("prev")}
            next={journal("next")}
            hrefFor={(n) => pageHref(PATH, { q: f.q, status: f.status }, n)}
          />
        }
      />
    </div>
  );
}
