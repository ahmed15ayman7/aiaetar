import { Newspaper } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";

import { MagCover } from "@/components/mag-cover";
import { FilterBar } from "@/components/filters";
import { Alert, Card, FilterChips, PageHead, Pagination, StatusBadge, buttonClass } from "@/components/ui";
import { day, filterHref, pageHref, pageNumber } from "@/lib/format";
import { backendGet } from "@/lib/server/backend";
import { currentUser } from "@/lib/server/current-user";

type Issue = { id: string; number: number; year: number; month: number; title: string; status: string; scheduledAt?: string | null; publishedAt?: string | null; pageCount: number; articleCount: number; coverFileId?: string | null };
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
  // Latin digits in both languages, as every other number on the dashboard.
  const monthName = new Intl.DateTimeFormat(`${locale}-u-nu-latn`, { month: "long", year: "numeric" });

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

      <FilterChips
        label={t("statusFilter")}
        options={[
          { label: t("all"), href: filterHref(PATH, f, { status: undefined }), current: !f.status },
          ...STATUSES.map((s) => ({ label: t(`status.${s}`), href: filterHref(PATH, f, { status: s }), current: f.status === s })),
        ]}
      />
      <div className="ai-row" style={{ justifyContent: "space-between" }}>
        <h2 className="card-h" style={{ margin: 0 }}>{t("issues")} <span className="ai-table-n ai-mono">{page.totalItems}</span></h2>
        <FilterBar
          path={PATH}
          initial={{ ...f }}
          carry={["status"]}
          submit={t("filter")}
          fields={[
            { kind: "select", name: "year", label: t("year"), allLabel: t("allYears"), options: years.map((y) => ({ value: String(y), label: String(y) })) },
          ]}
        />
      </div>
      {page.items.length === 0 ? (
        <Alert tone="info">{t("empty")}</Alert>
      ) : (
        <div className="issue-grid admin">
          {page.items.map((x) => {
            const label = `${t("issueNumber", { number: x.number })} · ${monthName.format(new Date(x.year, x.month - 1, 15))}`;
            return (
              <div key={x.id} className="issue-tile">
                <Link href={`/journal/issues/${x.id}`} aria-label={`${x.title} · ${label}`}>
                  <MagCover title={x.title} label={label} coverFileId={x.coverFileId} published={x.status === "Published"} />
                </Link>
                <b>{label}</b>
                <span className="small muted">{x.title}</span>
                <div className="ai-row" style={{ gap: 6 }}>
                  <StatusBadge status={x.status} label={t(`status.${x.status}`)} />
                  {x.status !== "Draft" ? <bdi className="small muted ai-mono">{day(x.publishedAt ?? x.scheduledAt)}</bdi> : null}
                </div>
                <span className="small muted">{t("articlesCol")}: <bdi className="ai-mono">{x.articleCount}</bdi> · {t("pages")}: <bdi className="ai-mono">{x.pageCount}</bdi></span>
              </div>
            );
          })}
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

      <Card title={t("categoriesLabel")} extra={<Link href="/journal/categories" className="card-link">{t("manageCategories")}</Link>}>
        <ul className="tabs" style={{ listStyle: "none", padding: 0, margin: 0 }}>
          {(categories.data ?? []).map((c) => (
            <li key={c.id} className="ai-chip" style={c.isActive ? undefined : { textDecoration: "line-through", opacity: 0.6 }}>
              {locale === "ar" ? c.nameAr || c.name : c.name}
            </li>
          ))}
        </ul>
        {canPublish ? null : <p className="small muted">{t("publishHint")}</p>}
      </Card>
    </div>
  );
}
