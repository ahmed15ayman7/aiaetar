import { FilePlus2 } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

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

      <div className="flex flex-wrap items-center justify-between gap-3">
        <FilterChips
          label={journal("statusFilter")}
          options={[
            { label: journal("all"), href: filterHref(PATH, f, { status: undefined }), current: !f.status },
            ...["Draft", "Published"].map((s) => ({ label: journal(`status.${s}`), href: filterHref(PATH, f, { status: s }), current: f.status === s })),
          ]}
        />
        <form action={PATH} className="flex flex-wrap gap-2">
          {f.status ? <input type="hidden" name="status" value={f.status} /> : null}
          <select name="issue" defaultValue={f.issue ?? ""} aria-label={journal("issue")} className="h-11 rounded-md border border-line-strong bg-surface px-3 text-sm text-ink">
            <option value="">{journal("allIssues")}</option>
            {(issues.data?.items ?? []).map((x) => (
              <option key={x.id} value={x.id}>{`#${x.number} · ${x.year}-${String(x.month).padStart(2, "0")}`}</option>
            ))}
          </select>
          <input name="q" type="search" defaultValue={f.q} placeholder={t("search")} aria-label={t("search")}
            className="h-11 w-64 max-w-full rounded-md border border-line-strong bg-surface px-3 text-sm text-ink placeholder:text-ink-muted" />
          <button type="submit" className={buttonClass("navy")}>{journal("filter")}</button>
        </form>
      </div>

      <section className="rounded-lg bg-surface p-6 shadow-card" aria-labelledby="register">
        <h2 id="register" className="mb-4 text-[22px] font-bold leading-8 text-heading">{t("register")}</h2>
        {page.items.length === 0 ? (
          <p className="text-ink-muted">{t("empty")}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-ink-muted">
                <tr>
                  {[journal("titleCol"), journal("author"), journal("category"), journal("issue"), journal("pageNo"), journal("statusCol")].map((h) => (
                    <th key={h} className="whitespace-nowrap px-2 py-2 text-start font-semibold">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {page.items.map((a) => (
                  <tr key={a.id} className="border-t border-line hover:bg-surface-sunken">
                    <td className="max-w-96 px-2 py-2">
                      <Link href={`/journal/articles/${a.id}`} className="font-semibold text-accent-ink hover:underline">{a.title}</Link>
                      <span className="ms-2 font-mono text-[12px] text-ink-muted" dir="ltr">{a.slug}</span>
                    </td>
                    <td className="px-2 py-2">{a.author}</td>
                    <td className="px-2 py-2">{a.categoryName ?? "—"}</td>
                    <td className="whitespace-nowrap px-2 py-2 font-mono">{a.issueRef ?? "—"}</td>
                    <td className="whitespace-nowrap px-2 py-2 font-mono">{a.pageNumber ?? "—"}</td>
                    <td className="px-2 py-2"><StatusBadge status={a.status} label={journal(`status.${a.status}`)} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination
          pageIndex={page.pageIndex}
          totalPages={page.totalPages}
          totalItems={page.totalItems}
          label={journal("page", { page: page.pageIndex, pages: page.totalPages, total: page.totalItems })}
          prev={journal("prev")}
          next={journal("next")}
          hrefFor={(n) => pageHref(PATH, { q: f.q, status: f.status, issue: f.issue }, n)}
        />
      </section>
    </div>
  );
}
