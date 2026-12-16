import { BookPlus } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { FilterChips, PageHead, Pagination, StatusBadge, buttonClass } from "@/components/ui";
import { filterHref, pageHref, pageNumber } from "@/lib/format";
import { backendGet } from "@/lib/server/backend";
import { currentUser } from "@/lib/server/current-user";
import { CATEGORIES } from "./options";

type Row = { id: string; code: string; title: string; category: string; status: string; hours: number; validityMonths?: number | null; fee: number };
type Page = { items: Row[]; pageIndex: number; totalPages: number; totalItems: number };
type Filters = { q?: string; category?: string; status?: string; page?: string };

const PATH = "/programs";
const BADGE: Record<string, string> = { Published: "Active", Draft: "Draft", Archived: "Inactive" };

// The programmes register (prototype Section "programs", F10): diplomas, courses, online programmes, workshops.
export default async function ProgramsPage({ searchParams }: { searchParams: Promise<Filters> }) {
  const me = await currentUser();
  if (!me.permissions.includes("programs.manage")) notFound();

  const f = await searchParams;
  const query = new URLSearchParams({ pageIndex: String(pageNumber(f.page)), pageSize: "25" });
  if (f.q) query.set("search", f.q);
  if (f.category) query.set("category", f.category);
  if (f.status) query.set("status", f.status);

  const [t, nav, list] = await Promise.all([getTranslations("programs"), getTranslations("nav"), backendGet<Page>(`programs?${query}`)]);
  const page = list.data ?? { items: [], pageIndex: 1, totalPages: 0, totalItems: 0 };

  return (
    <>
      <PageHead title={nav("programs")} sub={t("subtitle")} crumbs={[[nav("home"), "/"], [nav("programs")]]}>
        <Link href="/programs/new" className={buttonClass("primary")}><BookPlus size={16} aria-hidden />{t("add")}</Link>
      </PageHead>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <FilterChips
          label={t("category")}
          options={[{ label: t("all"), href: filterHref(PATH, f, { category: undefined }), current: !f.category }].concat(
            CATEGORIES.map((c) => ({ label: t(`categories.${c}`), href: filterHref(PATH, f, { category: c }), current: f.category === c })),
          )}
        />
        <form action={PATH} className="flex flex-wrap gap-2">
          {f.category ? <input type="hidden" name="category" value={f.category} /> : null}
          <select name="status" defaultValue={f.status ?? ""} aria-label={t("status")} className="ai-select" style={{ width: 160 }}>
            <option value="">{t("allStatuses")}</option>
            {["Draft", "Published", "Archived"].map((s) => <option key={s} value={s}>{t(`statuses.${s}`)}</option>)}
          </select>
          <input name="q" type="search" defaultValue={f.q} placeholder={t("search")} aria-label={t("search")} className="ai-input" style={{ width: 240, maxWidth: "100%" }} />
          <button type="submit" className={buttonClass("navy")}>{t("filter")}</button>
        </form>
      </div>

      <section className="ai-table" aria-labelledby="programs">
        <div className="ai-table-bar"><h3 id="programs" className="ai-table-title">{t("register")}</h3></div>
        {page.items.length === 0 ? (
          <p className="ai-table-empty" style={{ display: "block", margin: 0 }}>{t("empty")}</p>
        ) : (
          <div className="ai-table-scroll">
            <table>
              <thead>
                <tr>{[t("code"), t("title"), t("category"), t("hours"), t("fee"), t("status")].map((h) => <th key={h} scope="col">{h}</th>)}</tr>
              </thead>
              <tbody>
                {page.items.map((p) => (
                  <tr key={p.id}>
                    <td className="ai-mono" dir="ltr">{p.code}</td>
                    <td className="ai-td-lead"><Link href={`/programs/${p.id}`} style={{ fontWeight: 600 }}>{p.title}</Link></td>
                    <td>{t(`categories.${p.category}`)}</td>
                    <td className="ai-mono">{p.hours}</td>
                    <td className="ai-mono">{p.fee.toLocaleString("en-US")} {t("egp")}</td>
                    <td><StatusBadge status={BADGE[p.status] ?? "Draft"} label={t(`statuses.${p.status}`)} /></td>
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
          hrefFor={(n) => pageHref(PATH, { q: f.q, category: f.category, status: f.status }, n)}
        />
      </section>
    </>
  );
}
