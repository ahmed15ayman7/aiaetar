import { Building2 } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { FilterChips, PageHead, Pagination, StatusBadge, buttonClass } from "@/components/ui";
import { filterHref, pageHref, pageNumber } from "@/lib/format";
import { backendGet } from "@/lib/server/backend";
import { currentUser } from "@/lib/server/current-user";

type Row = { id: string; name: string; commercialRegister?: string | null; activity?: string | null; email?: string | null; isActive: boolean };
type Page = { items: Row[]; pageIndex: number; totalPages: number; totalItems: number };
type Filters = { q?: string; state?: string; page?: string };

const PATH = "/facilities";

// The facilities registry (prototype "facilities"): the organisations the institute qualifies, contracts with and
// issues organisation certificates to. Retired facilities stay in the register, because issued documents point at them.
export default async function FacilitiesPage({ searchParams }: { searchParams: Promise<Filters> }) {
  const me = await currentUser();
  if (!me.permissions.includes("facilities.view")) notFound();
  const canManage = me.permissions.includes("facilities.manage");

  const f = await searchParams;
  const query = new URLSearchParams({ pageIndex: String(pageNumber(f.page)), pageSize: "20" });
  if (f.q) query.set("search", f.q);
  if (f.state === "active") query.set("isActive", "true");
  if (f.state === "retired") query.set("isActive", "false");

  const [t, nav, list] = await Promise.all([
    getTranslations("facilities"),
    getTranslations("nav"),
    backendGet<Page>(`facilities?${query}`),
  ]);
  const page = list.data ?? { items: [], pageIndex: 1, totalPages: 0, totalItems: 0 };

  return (
    <div className="flex flex-col gap-6">
      <PageHead
        title={nav("facilities")}
        subtitle={t("subtitle")}
        actions={
          canManage ? (
            <Link href="/facilities/new" className={buttonClass("primary")}>
              <Building2 size={16} aria-hidden />
              {t("add")}
            </Link>
          ) : null
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <FilterChips
          label={t("stateFilter")}
          options={[
            { label: t("all"), href: filterHref(PATH, f, { state: undefined }), current: !f.state },
            { label: t("state.active"), href: filterHref(PATH, f, { state: "active" }), current: f.state === "active" },
            { label: t("state.retired"), href: filterHref(PATH, f, { state: "retired" }), current: f.state === "retired" },
          ]}
        />
        <form action={PATH} className="flex flex-wrap gap-2">
          {f.state ? <input type="hidden" name="state" value={f.state} /> : null}
          <input
            name="q"
            type="search"
            defaultValue={f.q}
            placeholder={t("search")}
            aria-label={t("search")}
            className="ai-input" style={{ width: 260, maxWidth: "100%" }}
          />
          <button type="submit" className={buttonClass("navy")}>{t("filter")}</button>
        </form>
      </div>

      <section className="ai-table" aria-labelledby="register">
        <div className="ai-table-bar"><h3 id="register" className="ai-table-title">{t("register")}</h3></div>
        {page.items.length === 0 ? (
          <p className="ai-table-empty" style={{ display: "block", margin: 0 }}>{t("empty")}</p>
        ) : (
          <div className="ai-table-scroll">
            <table>
              <thead>
                <tr>
                  {[t("name"), t("registerNumber"), t("activity"), t("email"), t("stateCol")].map((h) => (
                    <th key={h} scope="col">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {page.items.map((x) => (
                  <tr key={x.id}>
                    <td className="ai-td-lead max-w-80 truncate">
                      <Link href={`/facilities/${x.id}`} style={{ fontWeight: 600 }}>{x.name}</Link>
                    </td>
                    <td className="ai-mono" dir="ltr">{x.commercialRegister ?? "—"}</td>
                    <td>{x.activity ?? "—"}</td>
                    <td><bdi>{x.email ?? "—"}</bdi></td>
                    <td>
                      <StatusBadge status={x.isActive ? "Active" : "Inactive"} label={t(x.isActive ? "state.active" : "state.retired")} />
                    </td>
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
          hrefFor={(n) => pageHref(PATH, { q: f.q, state: f.state }, n)}
        />
      </section>
    </div>
  );
}
