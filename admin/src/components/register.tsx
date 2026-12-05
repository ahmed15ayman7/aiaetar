import Link from "next/link";
import type { ReactNode } from "react";
import { getTranslations } from "next-intl/server";

import { FilterChips, PageHead, Pagination } from "@/components/ui";
import { buttonClass } from "@/components/ui";
import { filterHref, pageHref, pageNumber } from "@/lib/format";
import { backendGet } from "@/lib/server/backend";

type Paged<T> = { items: T[]; pageIndex: number; totalPages: number; totalItems: number };

export type Chip = { param: string; label: string; options: { value: string; label: string }[] };
export type Column<T> = { label: string; cell: (row: T) => ReactNode };

// A read-only register over a paged backend list: search box, filter chips, "clear all", table, pagination.
// Filters live in the URL. A failed call shows an error line, never an empty-looking table.
export async function Register<T extends { id?: string }>({
  path,
  endpoint,
  title,
  subtitle,
  searchLabel,
  chips = [],
  toQuery,
  filters,
  columns,
  emptyText,
  rowKey,
}: {
  path: string;
  endpoint: string;
  title: string;
  subtitle: string;
  searchLabel: string;
  chips?: Chip[];
  toQuery: (f: Record<string, string | undefined>) => Record<string, string>;
  filters: Record<string, string | undefined>;
  columns: Column<T>[];
  emptyText: string;
  rowKey: (row: T) => string;
}) {
  const c = await getTranslations("register");
  const query = new URLSearchParams({ pageIndex: String(pageNumber(filters.page)), pageSize: "20", ...toQuery(filters) });
  const list = await backendGet<Paged<T>>(`${endpoint}?${query}`);
  const page = list.data ?? { items: [], pageIndex: 1, totalPages: 0, totalItems: 0 };
  const { page: _page, ...active } = filters;
  void _page;
  const anyActive = Object.values(active).some(Boolean);

  return (
    <div className="flex flex-col gap-6">
      <PageHead title={title} subtitle={subtitle} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          {chips.map((chip) => (
            <FilterChips
              key={chip.param}
              label={chip.label}
              options={[
                { label: c("all"), href: filterHref(path, filters, { [chip.param]: undefined }), current: !filters[chip.param] },
                ...chip.options.map((o) => ({ label: o.label, href: filterHref(path, filters, { [chip.param]: o.value }), current: filters[chip.param] === o.value })),
              ]}
            />
          ))}
          {anyActive ? <Link href={path} className="text-sm font-semibold text-accent-ink hover:underline">{c("clearAll")}</Link> : null}
        </div>
        <form action={path} className="flex flex-wrap gap-2">
          {chips.map((chip) => (filters[chip.param] ? <input key={chip.param} type="hidden" name={chip.param} value={filters[chip.param]} /> : null))}
          <input
            name="q"
            type="search"
            defaultValue={filters.q}
            placeholder={searchLabel}
            aria-label={searchLabel}
            className="h-11 w-72 max-w-full rounded-md border border-line-strong bg-surface px-3 text-sm text-ink placeholder:text-ink-muted"
          />
          <button type="submit" className={buttonClass("navy")}>{c("filter")}</button>
        </form>
      </div>
      <section className="rounded-lg bg-surface p-6 shadow-card" aria-label={title}>
        {!list.success ? (
          <p role="alert" className="text-revoked">{c("loadFailed")}</p>
        ) : page.items.length === 0 ? (
          <p className="text-ink-muted">{emptyText}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-ink-muted">
                <tr>
                  {columns.map((col) => (
                    <th key={col.label} className="whitespace-nowrap px-2 py-2 text-start font-semibold">{col.label}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {page.items.map((row) => (
                  <tr key={rowKey(row)} className="border-t border-line hover:bg-surface-sunken">
                    {columns.map((col) => (
                      <td key={col.label} className="px-2 py-2">{col.cell(row)}</td>
                    ))}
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
          label={c("page", { page: page.pageIndex, pages: page.totalPages, total: page.totalItems })}
          prev={c("prev")}
          next={c("next")}
          hrefFor={(n) => pageHref(path, active, n)}
        />
      </section>
    </div>
  );
}
