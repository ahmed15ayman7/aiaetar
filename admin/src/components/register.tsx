import { Search } from "lucide-react";
import { isValidElement, type ReactNode } from "react";
import { getTranslations } from "next-intl/server";

import { ActiveFilters } from "@/components/active-filters";
import { DataTable, type RowAction } from "@/components/data-table";
import { FilterChips, PageHead, Pagination } from "@/components/ui";
import { buttonClass } from "@/components/ui";
import { filterHref, pageHref, pageNumber } from "@/lib/format";
import { backendGet } from "@/lib/server/backend";

type Paged<T> = { items: T[]; pageIndex: number; totalPages: number; totalItems: number };

export type Chip = { param: string; label: string; options: { value: string; label: string }[] };
export type Column<T> = { label: string; cell: (row: T) => ReactNode };

// The plain text of a cell, which is what the column filter matches: strings, numbers, nested elements, and the
// label a badge carries.
export function plain(node: ReactNode): string {
  if (node === null || node === undefined || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(plain).join(" ");
  if (isValidElement<{ children?: ReactNode; label?: string }>(node)) return `${node.props.label ?? ""} ${plain(node.props.children)}`.trim();
  return "";
}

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
  rowActions,
  lead,
  actions,
  top,
  searchable = true,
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
  // The row's ⋮ menu, from what the signed-in user may do (the backend still decides).
  rowActions?: (row: T) => RowAction[];
  // The column that titles a row when the table turns into cards on a phone (default the first).
  lead?: number;
  // A control beside the page title (an invite button, for instance).
  actions?: ReactNode;
  // Drawn in place of the filter chips, for a page that has its own way to set the same filters.
  top?: ReactNode;
  // False when the backend list has no text search, so the box is not shown doing nothing.
  searchable?: boolean;
}) {
  const c = await getTranslations("register");
  const query = new URLSearchParams({ pageIndex: String(pageNumber(filters.page)), pageSize: "20", ...toQuery(filters) });
  const list = await backendGet<Paged<T>>(`${endpoint}?${query}`);
  const page = list.data ?? { items: [], pageIndex: 1, totalPages: 0, totalItems: 0 };
  const { page: _page, ...active } = filters;
  void _page;

  const pager = (
    <Pagination
      pageIndex={page.pageIndex}
      totalPages={page.totalPages}
      totalItems={page.totalItems}
      label={c("page", { page: page.pageIndex, pages: page.totalPages, total: page.totalItems })}
      prev={c("prev")}
      next={c("next")}
      hrefFor={(n) => pageHref(path, active, n)}
    />
  );

  return (
    <div className="flex flex-col gap-6">
      <PageHead title={title} subtitle={subtitle} actions={actions} />
      {top ?? (chips.length ? (
        <div className="ai-row" style={{ flexWrap: "wrap" }}>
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
        </div>
      ) : null)}
      {!list.success ? (
        <section className="ai-table" aria-label={title}>
          <p role="alert" className="ai-table-empty" style={{ color: "var(--status-revoked)" }}>{c("loadFailed")}</p>
        </section>
      ) : (
        <DataTable
          tableId={path}
          label={title}
          searchable={searchable}
          title={<h2 className="ai-table-title">{title}<span className="ai-table-n ai-mono">{page.totalItems}</span></h2>}
          tools={
            searchable ? (
              <form action={path} className="ai-row">
                {chips.map((chip) => (filters[chip.param] ? <input key={chip.param} type="hidden" name={chip.param} value={filters[chip.param]} /> : null))}
                <div className="ai-search">
                  <Search className="ai-icon" aria-hidden />
                  <input name="q" type="search" defaultValue={filters.q} placeholder={searchLabel} aria-label={searchLabel} className="ai-input" />
                </div>
                <button type="submit" className={buttonClass("navy", "md")}>{c("filter")}</button>
              </form>
            ) : null
          }
          chips={
            <ActiveFilters
              path={path}
              filters={filters}
              items={[
                ...(searchable ? [{ param: "q", label: c("search"), value: filters.q ?? "" }] : []),
                ...chips.map((chip) => ({ param: chip.param, label: chip.label, value: chip.options.find((o) => o.value === filters[chip.param])?.label ?? "" })),
              ]}
            />
          }
          empty={emptyText}
          columns={columns.map((col) => col.label)}
          rows={page.items.map((row) => ({ id: rowKey(row), cells: columns.map((col) => col.cell(row)), texts: columns.map((col) => plain(col.cell(row))), actions: rowActions?.(row) }))}
          foot={pager}
          lead={lead}
        />
      )}
    </div>
  );
}
