import { FilePlus2 } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { ActiveFilters } from "@/components/active-filters";
import { DataTable } from "@/components/data-table";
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

      <div className="flex flex-wrap items-center justify-between gap-3">
        <FilterChips
          label={t("statusFilter")}
          options={[
            { label: t("all"), href: filterHref(PATH, f, { status: undefined }), current: !f.status },
            ...STATUSES.map((s) => ({ label: t(`status.${s}`), href: filterHref(PATH, f, { status: s }), current: f.status === s })),
          ]}
        />
        <form action={PATH} className="flex flex-wrap gap-2">
          {f.status ? <input type="hidden" name="status" value={f.status} /> : null}
          <select name="kind" defaultValue={f.kind ?? ""} aria-label={t("kindLabel")} className="h-11 rounded-md border border-line-strong bg-surface px-3 text-sm text-ink">
            <option value="">{t("allKinds")}</option>
            {documentKinds.map((k) => <option key={k} value={k}>{t(`kindNames.${k}`)}</option>)}
          </select>
          <input name="q" type="search" defaultValue={f.q} placeholder={t("search")} aria-label={t("search")}
            className="h-11 w-64 max-w-full rounded-md border border-line-strong bg-surface px-3 text-sm text-ink placeholder:text-ink-muted" />
          <button type="submit" className={buttonClass("navy")}>{t("filter")}</button>
        </form>
      </div>

      <ActiveFilters
        path={PATH}
        filters={f}
        items={[
          { param: "q", label: t("filter"), value: f.q ?? "" },
          { param: "status", label: t("statusFilter"), value: f.status ? t(`status.${f.status}`) : "" },
          { param: "kind", label: t("kindLabel"), value: f.kind ? t(`kindNames.${f.kind}`, { defaultValue: f.kind }) : "" },
        ]}
      />
      <section className="rounded-lg bg-surface p-6 shadow-card" aria-labelledby="register">
        <h2 id="register" className="mb-4 text-[22px] font-bold leading-8 text-heading">{t("register")}</h2>
        {page.items.length === 0 ? (
          <p className="text-ink-muted">{t("empty")}</p>
        ) : (
          <DataTable
            tableId="/documents"
            columns={[t("number"), t("title"), t("kindCol"), t("holder"), t("issuedAt"), t("statusCol")]}
            rows={page.items.map((d) => {
              const kind = t(`kindNames.${d.kind}`, { defaultValue: d.kindName });
              const status = t(`status.${d.status}`);
              return {
                id: d.id,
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
          />
        )}
        <Pagination
          pageIndex={page.pageIndex}
          totalPages={page.totalPages}
          totalItems={page.totalItems}
          label={t("page", { page: page.pageIndex, pages: page.totalPages, total: page.totalItems })}
          prev={t("prev")}
          next={t("next")}
          hrefFor={(n) => pageHref(PATH, { q: f.q, kind: f.kind, status: f.status }, n)}
        />
      </section>
    </div>
  );
}
