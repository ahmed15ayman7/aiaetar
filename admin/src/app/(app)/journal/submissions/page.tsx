import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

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

      <div className="flex flex-wrap items-center justify-between gap-3">
        <FilterChips
          label={journal("statusFilter")}
          options={[
            { label: journal("all"), href: filterHref(PATH, f, { status: undefined }), current: !f.status },
            ...STATUSES.map((s) => ({ label: journal(`status.${s}`), href: filterHref(PATH, f, { status: s }), current: f.status === s })),
          ]}
        />
        <form action={PATH} className="flex flex-wrap gap-2">
          {f.status ? <input type="hidden" name="status" value={f.status} /> : null}
          <input name="q" type="search" defaultValue={f.q} placeholder={t("search")} aria-label={t("search")}
            className="h-11 w-72 max-w-full rounded-md border border-line-strong bg-surface px-3 text-sm text-ink placeholder:text-ink-muted" />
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
                  {[t("tracking"), t("writer"), t("titleCol"), journal("category"), t("versions"), t("received"), journal("statusCol")].map((h) => (
                    <th key={h} className="whitespace-nowrap px-2 py-2 text-start font-semibold">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {page.items.map((s) => (
                  <tr key={s.id} className="border-t border-line hover:bg-surface-sunken">
                    <td className="whitespace-nowrap px-2 py-2 font-mono" dir="ltr">{s.trackingNumber}</td>
                    <td className="px-2 py-2">
                      <div className="font-semibold">{s.fullName}</div>
                      <bdi className="text-[13px] text-ink-muted">{s.email}</bdi>
                    </td>
                    <td className="max-w-80 px-2 py-2">
                      <Link href={`/journal/submissions/${s.id}`} className="font-semibold text-accent-ink hover:underline">{s.title}</Link>
                    </td>
                    <td className="px-2 py-2">{s.categoryName ?? "—"}</td>
                    <td className="whitespace-nowrap px-2 py-2 font-mono">{s.versionCount}</td>
                    <td className="whitespace-nowrap px-2 py-2 font-mono">{dateTime(s.createdAt)}</td>
                    <td className="px-2 py-2"><StatusBadge status={s.status} label={journal(`status.${s.status}`)} /></td>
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
          hrefFor={(n) => pageHref(PATH, { q: f.q, status: f.status }, n)}
        />
      </section>
    </div>
  );
}
