import { FilePlus2 } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { ActiveFilters } from "@/components/active-filters";
import { DataTable } from "@/components/data-table";
import { FilterBar } from "@/components/filters";
import { FilterChips, PageHead, Pagination, StatusBadge, buttonClass } from "@/components/ui";
import { day, filterHref, pageHref, pageNumber } from "@/lib/format";
import { backendGet } from "@/lib/server/backend";
import { currentUser } from "@/lib/server/current-user";
import { documentKinds } from "./document-kinds";

type Row = { id: string; kind: string; kindName: string; title: string; holderName: string; number?: string | null; status: string; issuedAt?: string | null };
type Page = { items: Row[]; pageIndex: number; totalPages: number; totalItems: number };
type Filters = { q?: string; kind?: string; status?: string; page?: string };

const PATH = "/documents";
const STATUSES = ["Draft", "PendingApproval", "Issued", "Withdrawn"];

// The rest of the document register (prototype "documents"): the results transcript, the professional assessment,
// and the four reports the institute prepares outside the system. Certificates and badges keep their own registers.
export default async function DocumentsPage({ searchParams }: { searchParams: Promise<Filters> }) {
  const me = await currentUser();
  if (!me.permissions.includes("documents.view")) notFound();
  const canDraft = me.permissions.includes("documents.draft");

  const f = await searchParams;
  const query = new URLSearchParams({ pageIndex: String(pageNumber(f.page)), pageSize: "20" });
  if (f.q) query.set("search", f.q);
  if (f.kind) query.set("kind", f.kind);
  if (f.status) query.set("status", f.status);

  const [t, nav, list] = await Promise.all([
    getTranslations("documents"),
    getTranslations("nav"),
    backendGet<Page>(`documents?${query}`),
  ]);
  const page = list.data ?? { items: [], pageIndex: 1, totalPages: 0, totalItems: 0 };

  return (
    <div className="flex flex-col gap-6">
      <PageHead
        title={nav("documents")}
        subtitle={t("subtitle")}
        actions={
          canDraft ? (
            <Link href="/documents/new" className={buttonClass("primary")}>
              <FilePlus2 size={16} aria-hidden />
              {t("add")}
            </Link>
          ) : null
        }
      />

      <div className="ai-row" style={{ flexWrap: "wrap" }}>
        <FilterChips
          label={t("statusFilter")}
          options={[
            { label: t("all"), href: filterHref(PATH, f, { status: undefined }), current: !f.status },
            ...STATUSES.map((s) => ({ label: t(`status.${s}`), href: filterHref(PATH, f, { status: s }), current: f.status === s })),
          ]}
        />
      </div>
      <DataTable
        lead={1}
        tableId="/documents"
        label={t("register")}
        title={<h2 className="ai-table-title">{t("register")}<span className="ai-table-n ai-mono">{page.totalItems}</span></h2>}
        tools={
        <FilterBar
          path={PATH}
          initial={{ ...f }}
          carry={["status"]}
          submit={t("filter")}
          fields={[
            { kind: "select", name: "kind", label: t("kindLabel"), allLabel: t("allKinds"), options: documentKinds.map((k) => ({ value: k, label: t(`kindNames.${k}`) })) },
            { kind: "search", name: "q", label: t("search"), placeholder: t("search") },
          ]}
        />
        }
        chips={
      <ActiveFilters
        path={PATH}
        filters={f}
        items={[
          { param: "q", label: t("filter"), value: f.q ?? "" },
          { param: "status", label: t("statusFilter"), value: f.status ? t(`status.${f.status}`) : "" },
          { param: "kind", label: t("kindLabel"), value: f.kind ? t(`kindNames.${f.kind}`, { defaultValue: f.kind }) : "" },
        ]}
      />
        }
        empty={t("empty")}
        columns={[t("number"), t("title"), t("kindCol"), t("holder"), t("issuedAt"), t("statusCol")]}
            rows={page.items.map((d) => {
              const kind = t(`kindNames.${d.kind}`, { defaultValue: d.kindName });
              const status = t(`status.${d.status}`);
              return {
                id: d.id,
                actions: [
                  { kind: "open", href: `/documents/${d.id}` },
                  ...(canDraft && d.status === "Draft" ? [{ kind: "delete", path: `documents/${d.id}` } as const] : []),
                ],
                texts: [d.number ?? "", d.title, kind, d.holderName, day(d.issuedAt), status],
                cells: [
                  <span key="n" className="whitespace-nowrap font-mono" dir="ltr">{d.number ?? "—"}</span>,
                  <Link key="t" href={`/documents/${d.id}`} className="font-semibold text-accent-ink hover:underline">{d.title}</Link>,
                  kind,
                  <span key="h" title={d.holderName}>{d.holderName}</span>,
                  <span key="i" className="whitespace-nowrap font-mono">{day(d.issuedAt)}</span>,
                  <StatusBadge key="s" status={d.status} label={status} />,
                ],
              };
            })}
        foot={
        <Pagination
          pageIndex={page.pageIndex}
          totalPages={page.totalPages}
          totalItems={page.totalItems}
          label={t("page", { page: page.pageIndex, pages: page.totalPages, total: page.totalItems })}
          prev={t("prev")}
          next={t("next")}
          hrefFor={(n) => pageHref(PATH, { q: f.q, kind: f.kind, status: f.status }, n)}
        />
        }
      />
    </div>
  );
}
