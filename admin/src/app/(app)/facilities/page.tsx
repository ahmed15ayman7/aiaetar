import { Building2, Link2 } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { DataTable } from "@/components/data-table";
import { FilterBar } from "@/components/filters";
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
          <>
            {["programs.manage", "people.view"].every((p) => me.permissions.includes(p)) ? (
              <Link href="/facilities/cohorts" className={buttonClass("outline")}>
                <Link2 size={16} aria-hidden />
                {t("linkCohorts")}
              </Link>
            ) : null}
            {canManage ? (
              <Link href="/facilities/new" className={buttonClass("primary")}>
                <Building2 size={16} aria-hidden />
                {t("add")}
              </Link>
            ) : null}
          </>
        }
      />

      <FilterChips
        label={t("stateFilter")}
        options={[
          { label: t("all"), href: filterHref(PATH, f, { state: undefined }), current: !f.state },
          { label: t("state.active"), href: filterHref(PATH, f, { state: "active" }), current: f.state === "active" },
          { label: t("state.retired"), href: filterHref(PATH, f, { state: "retired" }), current: f.state === "retired" },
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
            carry={["state"]}
            submit={t("filter")}
            fields={[{ kind: "search", name: "q", label: t("search"), placeholder: t("search") }]}
          />
        }
        empty={t("empty")}
        columns={[t("name"), t("registerNumber"), t("activity"), t("email"), t("stateCol")]}
        rows={page.items.map((x) => {
          const state = t(x.isActive ? "state.active" : "state.retired");
          return {
            id: x.id,
            actions: [{ kind: "open", href: `/facilities/${x.id}` }, ...(canManage ? [{ kind: "delete", path: `facilities/${x.id}` } as const] : [])],
            texts: [x.name, x.commercialRegister ?? "", x.activity ?? "", x.email ?? "", state],
            cells: [
              <Link key="n" href={`/facilities/${x.id}`} className="font-semibold text-accent-ink hover:underline">{x.name}</Link>,
              <span key="r" className="ai-mono" dir="ltr">{x.commercialRegister ?? "—"}</span>,
              x.activity ?? "—",
              <bdi key="e">{x.email ?? "—"}</bdi>,
              <StatusBadge key="s" status={x.isActive ? "Active" : "Inactive"} label={state} />,
            ],
          };
        })}
        foot={
          <Pagination
            pageIndex={page.pageIndex}
            totalPages={page.totalPages}
            totalItems={page.totalItems}
            label={t("page", { page: page.pageIndex, pages: page.totalPages, total: page.totalItems })}
            prev={t("prev")}
            next={t("next")}
            hrefFor={(n) => pageHref(PATH, { q: f.q, state: f.state }, n)}
          />
        }
      />
    </div>
  );
}
