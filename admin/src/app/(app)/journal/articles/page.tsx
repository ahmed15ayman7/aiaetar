import { FilePlus2 } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { DataTable } from "@/components/data-table";
import { FilterBar } from "@/components/filters";
import { FilterChips, PageHead, Pagination, StatusBadge, buttonClass } from "@/components/ui";
import { filterHref, pageHref, pageNumber } from "@/lib/format";
import { backendGet } from "@/lib/server/backend";
import { currentUser } from "@/lib/server/current-user";

type Row = { id: string; slug: string; title: string; author: string; categoryName?: string | null; issueRef?: string | null; pageNumber?: number | null; status: string; publishedAt?: string | null };
type Page = { items: Row[]; pageIndex: number; totalPages: number; totalItems: number };
type Issue = { id: string; number: number; year: number; month: number; title: string };
type Filters = { q?: string; status?: string; issue?: string; page?: string };

const PATH = "/journal/articles";

export default async function ArticlesPage({ searchParams }: { searchParams: Promise<Filters> }) {
  const me = await currentUser();
  if (!me.permissions.includes("magazine.edit")) notFound();

  const f = await searchParams;
  const query = new URLSearchParams({ pageIndex: String(pageNumber(f.page)), pageSize: "20" });
  if (f.q) query.set("search", f.q);
  if (f.status) query.set("status", f.status);
  if (f.issue) query.set("issueId", f.issue);

  const [t, journal, nav, list, issues] = await Promise.all([
    getTranslations("journal.articles"),
    getTranslations("journal"),
    getTranslations("nav"),
    backendGet<Page>(`magazine/articles?${query}`),
    backendGet<{ items: Issue[] }>("magazine/issues?pageSize=100"),
  ]);
  const page = list.data ?? { items: [], pageIndex: 1, totalPages: 0, totalItems: 0 };

  return (
    <div className="flex flex-col gap-6">
      <PageHead
        title={t("title")}
        subtitle={t("subtitle")}
        actions={
          <>
            <Link href="/journal" className={buttonClass("outline")}>{nav("journal")}</Link>
            <Link href="/journal/articles/new" className={buttonClass("primary")}>
              <FilePlus2 size={16} aria-hidden />
              {t("add")}
            </Link>
          </>
        }
      />

      <FilterChips
          label={journal("statusFilter")}
          options={[
            { label: journal("all"), href: filterHref(PATH, f, { status: undefined }), current: !f.status },
            ...["Draft", "Published"].map((s) => ({ label: journal(`status.${s}`), href: filterHref(PATH, f, { status: s }), current: f.status === s })),
          ]}
        />
      <DataTable
        tableId={PATH}
        label={t("register")}
        title={<h2 className="ai-table-title">{t("register")}<span className="ai-table-n ai-mono">{page.totalItems}</span></h2>}
        tools={
          <FilterBar
            path={PATH}
            initial={{ ...f }}
            carry={["status"]}
            submit={journal("filter")}
            fields={[
              {
                kind: "select",
                name: "issue",
                label: journal("issue"),
                allLabel: journal("allIssues"),
                options: (issues.data?.items ?? []).map((x) => ({ value: x.id, label: `#${x.number} · ${x.year}-${String(x.month).padStart(2, "0")}` })),
              },
              { kind: "search", name: "q", label: t("search"), placeholder: t("search") },
            ]}
          />
        }
        empty={t("empty")}
        columns={[journal("titleCol"), journal("author"), journal("category"), journal("issue"), journal("pageNo"), journal("statusCol")]}
        rows={page.items.map((a) => ({
          id: a.id,
          actions: [{ kind: "open", href: `/journal/articles/${a.id}` }, ...(a.status === "Draft" ? [{ kind: "delete", path: `magazine/articles/${a.id}` } as const] : [])],
          texts: [a.title, a.author, a.categoryName ?? "", a.issueRef ?? "", String(a.pageNumber ?? ""), journal(`status.${a.status}`)],
          cells: [
            <span key="t">
              <Link href={`/journal/articles/${a.id}`} className="font-semibold text-accent-ink hover:underline">{a.title}</Link>{" "}
              <span className="small muted ai-mono" dir="ltr">{a.slug}</span>
            </span>,
            a.author,
            a.categoryName ?? "—",
            <span key="i" className="ai-mono">{a.issueRef ?? "—"}</span>,
            <span key="p" className="ai-mono">{a.pageNumber ?? "—"}</span>,
            <StatusBadge key="s" status={a.status} label={journal(`status.${a.status}`)} />,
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
            hrefFor={(n) => pageHref(PATH, { q: f.q, status: f.status, issue: f.issue }, n)}
          />
        }
      />
    </div>
  );
}
