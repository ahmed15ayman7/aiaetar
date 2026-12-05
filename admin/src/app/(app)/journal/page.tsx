import { Newspaper } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";

import { Card, FilterChips, PageHead, Pagination, StatusBadge, buttonClass } from "@/components/ui";
import { day, filterHref, pageHref, pageNumber } from "@/lib/format";
import { backendGet } from "@/lib/server/backend";
import { currentUser } from "@/lib/server/current-user";

type Issue = { id: string; number: number; year: number; month: number; title: string; status: string; scheduledAt?: string | null; publishedAt?: string | null; pageCount: number; articleCount: number };
type Page = { items: Issue[]; pageIndex: number; totalPages: number; totalItems: number };
type Category = { id: string; slug: string; name: string; nameAr?: string | null; order: number; isActive: boolean };
type Filters = { status?: string; year?: string; page?: string };

const PATH = "/journal";
const STATUSES = ["Draft", "Scheduled", "Published"];

// The journal (prototype "magazine"): the monthly issues, their articles, the writers' submissions and the
// categories. Reading the magazine is public; preparing and publishing it are the magazine permissions.
export default async function JournalPage({ searchParams }: { searchParams: Promise<Filters> }) {
  const me = await currentUser();
  if (!me.permissions.includes("magazine.edit")) notFound();
  const canPublish = me.permissions.includes("magazine.publish");

  const f = await searchParams;
  const query = new URLSearchParams({ pageIndex: String(pageNumber(f.page)), pageSize: "20" });
  if (f.status) query.set("status", f.status);
  if (f.year) query.set("year", f.year);

  const [t, nav, list, categories, locale] = await Promise.all([
    getTranslations("journal"),
    getTranslations("nav"),
    backendGet<Page>(`magazine/issues?${query}`),
    backendGet<Category[]>("magazine/categories"),
    getLocale(),
  ]);
  const page = list.data ?? { items: [], pageIndex: 1, totalPages: 0, totalItems: 0 };
  const years = Array.from(new Set(page.items.map((x) => x.year))).sort((a, b) => b - a);

  return (
    <div className="flex flex-col gap-6">
      <PageHead
        title={nav("journal")}
        subtitle={t("subtitle")}
        actions={
          <>
            <Link href="/journal/submissions" className={buttonClass("outline")}>{t("submissionsLabel")}</Link>
            <Link href="/journal/articles" className={buttonClass("outline")}>{t("articlesLabel")}</Link>
            <Link href="/journal/issues/new" className={buttonClass("primary")}>
              <Newspaper size={16} aria-hidden />
              {t("newIssue")}
            </Link>
          </>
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
          <select name="year" defaultValue={f.year ?? ""} aria-label={t("year")} className="h-11 rounded-md border border-line-strong bg-surface px-3 text-sm text-ink">
            <option value="">{t("allYears")}</option>
            {years.map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
          <button type="submit" className={buttonClass("navy")}>{t("filter")}</button>
        </form>
      </div>

      <section className="rounded-lg bg-surface p-6 shadow-card" aria-labelledby="issues">
        <h2 id="issues" className="mb-4 text-[22px] font-bold leading-8 text-heading">{t("issues")}</h2>
        {page.items.length === 0 ? (
          <p className="text-ink-muted">{t("empty")}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-ink-muted">
                <tr>
                  {[t("issue"), t("titleCol"), t("articlesCol"), t("pages"), t("published"), t("statusCol")].map((h) => (
                    <th key={h} className="whitespace-nowrap px-2 py-2 text-start font-semibold">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {page.items.map((x) => (
                  <tr key={x.id} className="border-t border-line hover:bg-surface-sunken">
                    <td className="whitespace-nowrap px-2 py-2 font-mono" dir="ltr">{`${x.year}-${String(x.month).padStart(2, "0")}`}</td>
                    <td className="max-w-96 px-2 py-2">
                      <Link href={`/journal/issues/${x.id}`} className="font-semibold text-accent-ink hover:underline">{x.title}</Link>
                      <span className="ms-2 text-[13px] text-ink-muted">{t("issueNumber", { number: x.number })}</span>
                    </td>
                    <td className="whitespace-nowrap px-2 py-2 font-mono">{x.articleCount}</td>
                    <td className="whitespace-nowrap px-2 py-2 font-mono">{x.pageCount}</td>
                    <td className="whitespace-nowrap px-2 py-2 font-mono">{day(x.publishedAt ?? x.scheduledAt)}</td>
                    <td className="px-2 py-2"><StatusBadge status={x.status} label={t(`status.${x.status}`)} /></td>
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
          label={t("page", { page: page.pageIndex, pages: page.totalPages, total: page.totalItems })}
          prev={t("prev")}
          next={t("next")}
          hrefFor={(n) => pageHref(PATH, { status: f.status, year: f.year }, n)}
        />
      </section>

      <Card title={t("categoriesLabel")} extra={<Link href="/journal/categories" className="text-sm text-accent-ink hover:underline">{t("manageCategories")}</Link>}>
        <ul className="flex flex-wrap gap-2 text-sm">
          {(categories.data ?? []).map((c) => (
            <li key={c.id} className={`rounded-full px-3 py-1 ${c.isActive ? "bg-surface-sunken text-ink" : "bg-draft-bg text-ink-muted line-through"}`}>
              {locale === "ar" ? c.nameAr || c.name : c.name}
            </li>
          ))}
        </ul>
        {canPublish ? null : <p className="mt-3 text-[13px] text-ink-muted">{t("publishHint")}</p>}
      </Card>
    </div>
  );
}
