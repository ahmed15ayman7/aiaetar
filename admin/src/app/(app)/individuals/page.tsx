import { UserPlus } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { FilterChips, PageHead, Pagination, StatusBadge, buttonClass } from "@/components/ui";
import { filterHref, pageHref, pageNumber } from "@/lib/format";
import { backendGet } from "@/lib/server/backend";
import { currentUser } from "@/lib/server/current-user";

type Row = { id: string; fullName: string; idNumberMasked: string; nationality: string; phoneMasked?: string | null; email?: string | null; roles: string[]; isComplete: boolean };
type Page = { items: Row[]; pageIndex: number; totalPages: number; totalItems: number };
type Filters = { q?: string; role?: string; incomplete?: string; page?: string };

const PATH = "/individuals";

// The people register (prototype Section "individuals"): trainees, trainers and staff, one record per person.
// The national ID and phone are masked here; revealing them is its own audited request on the profile.
export default async function IndividualsPage({ searchParams }: { searchParams: Promise<Filters> }) {
  const me = await currentUser();
  if (!me.permissions.includes("people.view")) notFound();

  const f = await searchParams;
  const query = new URLSearchParams({ pageIndex: String(pageNumber(f.page)), pageSize: "25" });
  if (f.q) query.set("search", f.q);
  if (f.role) query.set("role", f.role);
  if (f.incomplete) query.set("incompleteOnly", "true");

  const [t, nav, list] = await Promise.all([getTranslations("people"), getTranslations("nav"), backendGet<Page>(`people?${query}`)]);
  const page = list.data ?? { items: [], pageIndex: 1, totalPages: 0, totalItems: 0 };

  return (
    <>
      <PageHead title={nav("individuals")} sub={t("subtitle")} crumbs={[[nav("home"), "/"], [nav("individuals")]]}>
        {me.permissions.includes("people.manage") ? (
          <Link href="/individuals/new" className={buttonClass("primary")}><UserPlus size={16} aria-hidden />{t("add")}</Link>
        ) : null}
      </PageHead>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <FilterChips
          label={t("role")}
          options={[
            { label: t("all"), href: filterHref(PATH, f, { role: undefined, incomplete: undefined }), current: !f.role && !f.incomplete },
            ...["Trainee", "Trainer", "Staff"].map((r) => ({ label: t(`roles.${r}`), href: filterHref(PATH, f, { role: r, incomplete: undefined }), current: f.role === r })),
            { label: t("incomplete"), href: filterHref(PATH, f, { incomplete: "1", role: undefined }), current: Boolean(f.incomplete) },
          ]}
        />
        <form action={PATH} className="flex flex-wrap gap-2">
          {f.role ? <input type="hidden" name="role" value={f.role} /> : null}
          <input name="q" type="search" defaultValue={f.q} placeholder={t("search")} aria-label={t("search")} className="ai-input" style={{ width: 280, maxWidth: "100%" }} />
          <button type="submit" className={buttonClass("navy")}>{t("filter")}</button>
        </form>
      </div>

      <section className="ai-table" aria-labelledby="people">
        <div className="ai-table-bar"><h3 id="people" className="ai-table-title">{t("register")}</h3></div>
        {page.items.length === 0 ? (
          <p className="ai-table-empty" style={{ display: "block", margin: 0 }}>{t("empty")}</p>
        ) : (
          <div className="ai-table-scroll">
            <table>
              <thead>
                <tr>{[t("name"), t("idNumber"), t("phone"), t("email"), t("rolesTitle"), t("dataState")].map((h) => <th key={h} scope="col">{h}</th>)}</tr>
              </thead>
              <tbody>
                {page.items.map((p) => (
                  <tr key={p.id}>
                    <td className="ai-td-lead">
                      <span className="pf-cell">
                        <span className="av" aria-hidden>{p.fullName.trim().charAt(0)}</span>
                        <Link href={`/individuals/${p.id}`} style={{ fontWeight: 600 }}>{p.fullName}</Link>
                      </span>
                    </td>
                    <td className="ai-mono" dir="ltr">{p.idNumberMasked}</td>
                    <td className="ai-mono" dir="ltr">{p.phoneMasked ?? "—"}</td>
                    <td><bdi>{p.email ?? "—"}</bdi></td>
                    <td>{p.roles.map((r) => t(`roles.${r}`)).join(" · ")}</td>
                    <td><StatusBadge status={p.isComplete ? "Active" : "Draft"} label={t(p.isComplete ? "complete" : "incomplete")} /></td>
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
          hrefFor={(n) => pageHref(PATH, { q: f.q, role: f.role, incomplete: f.incomplete }, n)}
        />
      </section>
    </>
  );
}
