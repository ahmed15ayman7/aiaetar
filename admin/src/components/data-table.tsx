"use client";

import { ChevronDown, Columns3, Filter } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useMemo, useState, type ReactNode } from "react";

export type TableRow = { id: string; cells: ReactNode[]; texts: string[] };

// The register's table controls: show or hide columns (remembered per table in this browser), a text filter on each
// column, and a row expand that lists every column in full. Filters apply to the rows on the current page only, and
// the table says so. Searching across all pages is the register's own search box.
export function DataTable({ tableId, columns, rows, searchable = true }: { tableId: string; columns: string[]; rows: TableRow[]; searchable?: boolean }) {
  const t = useTranslations("table");
  const [hidden, setHidden] = useState<number[]>([]);
  const [filters, setFilters] = useState<string[]>(() => columns.map(() => ""));
  const [filtering, setFiltering] = useState(false);
  const [open, setOpen] = useState<string[]>([]);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(`cols:${tableId}`) ?? "[]") as number[];
      // eslint-disable-next-line react-hooks/set-state-in-effect -- read once after mount: localStorage does not exist on the server
      if (Array.isArray(saved)) setHidden(saved.filter((i) => Number.isInteger(i) && i >= 0 && i < columns.length));
    } catch {
      /* a corrupt value is ignored */
    }
  }, [tableId, columns.length]);

  function toggle(index: number) {
    setHidden((current) => {
      const next = current.includes(index) ? current.filter((i) => i !== index) : [...current, index];
      // Never hide the last visible column.
      if (next.length >= columns.length) return current;
      try {
        localStorage.setItem(`cols:${tableId}`, JSON.stringify(next));
      } catch {
        /* storage may be blocked */
      }
      return next;
    });
  }

  const visible = useMemo(() => columns.map((_, i) => i).filter((i) => !hidden.includes(i)), [columns, hidden]);
  const shown = rows.filter((r) => filters.every((f, i) => !f.trim() || r.texts[i]?.toLowerCase().includes(f.trim().toLowerCase())));
  const anyFilter = filters.some((f) => f.trim());

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-end gap-2">
        {anyFilter ? (
          <button type="button" onClick={() => setFilters(columns.map(() => ""))} className="text-sm font-semibold text-accent-ink hover:underline">
            {t("clearColumnFilters")}
          </button>
        ) : null}
        <button
          type="button"
          aria-pressed={filtering}
          onClick={() => setFiltering((v) => !v)}
          className="inline-flex h-9 items-center gap-2 rounded-md border border-line-strong px-3 text-sm text-ink hover:bg-surface-sunken"
        >
          <Filter size={14} aria-hidden />
          {t("columnFilter")}
        </button>
        <details className="relative">
          <summary className="inline-flex h-9 cursor-pointer list-none items-center gap-2 rounded-md border border-line-strong px-3 text-sm text-ink hover:bg-surface-sunken [&::-webkit-details-marker]:hidden">
            <Columns3 size={14} aria-hidden />
            {t("columns")}
          </summary>
          <div role="group" aria-label={t("columns")} className="absolute end-0 top-10 z-20 flex w-56 flex-col gap-1 rounded-lg border border-line bg-surface p-3 shadow-card">
            {columns.map((c, i) => (
              <label key={c} className="flex items-center gap-2 text-sm text-ink">
                <input type="checkbox" checked={!hidden.includes(i)} onChange={() => toggle(i)} className="size-4 accent-[var(--color-accent)]" />
                {c}
              </label>
            ))}
          </div>
        </details>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-ink-muted">
            <tr>
              <th className="w-8 px-1 py-2"><span className="sr-only">{t("expand")}</span></th>
              {visible.map((i) => (
                <th key={columns[i]} className="whitespace-nowrap px-2 py-2 text-start font-semibold">{columns[i]}</th>
              ))}
            </tr>
            {filtering ? (
              <tr>
                <th />
                {visible.map((i) => (
                  <th key={columns[i]} className="px-2 pb-2 font-normal">
                    <input
                      value={filters[i]}
                      onChange={(e) => setFilters((cur) => cur.map((v, j) => (j === i ? e.target.value : v)))}
                      aria-label={t("filterColumn", { column: columns[i] })}
                      placeholder={t("filterPlaceholder")}
                      className="h-8 w-full min-w-24 rounded-sm border border-line-strong bg-surface px-2 text-xs text-ink placeholder:text-ink-muted"
                    />
                  </th>
                ))}
              </tr>
            ) : null}
          </thead>
          <tbody>
            {shown.map((r) => {
              const isOpen = open.includes(r.id);
              return (
                <RowGroup key={r.id}>
                  <tr className="border-t border-line hover:bg-surface-sunken">
                    <td className="px-1 py-2">
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        aria-label={t("expandRow")}
                        onClick={() => setOpen((cur) => (isOpen ? cur.filter((x) => x !== r.id) : [...cur, r.id]))}
                        className="flex size-7 items-center justify-center rounded-sm text-ink-muted hover:bg-surface-sunken hover:text-ink"
                      >
                        <ChevronDown size={16} aria-hidden className={isOpen ? "" : "-rotate-90 rtl:rotate-90"} />
                      </button>
                    </td>
                    {visible.map((i) => (
                      <td key={columns[i]} className="px-2 py-2">{r.cells[i]}</td>
                    ))}
                  </tr>
                  {isOpen ? (
                    <tr className="bg-surface-sunken">
                      <td />
                      <td colSpan={visible.length} className="px-2 py-3">
                        <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
                          {columns.map((c, i) => (
                            <div key={c} className="flex flex-col">
                              <dt className="text-xs text-ink-muted">{c}</dt>
                              <dd className="text-sm text-ink">{r.cells[i]}</dd>
                            </div>
                          ))}
                        </dl>
                      </td>
                    </tr>
                  ) : null}
                </RowGroup>
              );
            })}
          </tbody>
        </table>
        {shown.length === 0 ? <p className="py-4 text-ink-muted">{t("noMatchOnPage")}</p> : null}
      </div>
      <p className="text-xs text-ink-muted">{searchable ? t("pageOnly") : t("pageOnlyNoSearch")}</p>
    </div>
  );
}

function RowGroup({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
