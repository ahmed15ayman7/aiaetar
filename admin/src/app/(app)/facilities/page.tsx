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
            className="h-11 w-72 max-w-full rounded-md border border-line-strong bg-surface px-3 text-sm text-ink placeholder:text-ink-muted"
          />
          <button type="submit" className={buttonClass("navy")}>{t("filter")}</button>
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
                  {[t("name"), t("registerNumber"), t("activity"), t("email"), t("stateCol")].map((h) => (
                    <th key={h} className="whitespace-nowrap px-2 py-2 text-start font-semibold">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {page.items.map((x) => (
                  <tr key={x.id} className="border-t border-line hover:bg-surface-sunken">
                    <td className="max-w-80 px-2 py-2">
                      <Link href={`/facilities/${x.id}`} className="font-semibold text-accent-ink hover:underline">{x.name}</Link>
                    </td>
                    <td className="whitespace-nowrap px-2 py-2 font-mono" dir="ltr">{x.commercialRegister ?? "—"}</td>
                    <td className="px-2 py-2">{x.activity ?? "—"}</td>
                    <td className="px-2 py-2"><bdi>{x.email ?? "—"}</bdi></td>
                    <td className="px-2 py-2">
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
