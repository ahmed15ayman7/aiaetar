"use client";

import { ChevronDown, Columns3, Filter } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useMemo, useState, type ReactNode } from "react";

export type TableRow = { id: string; cells: ReactNode[]; texts: string[] };

// The register's table controls: show or hide columns (remembered per table in this browser), a text filter on each
// column, and a row expand that lists every column in full. Filters apply to the rows on the current page only, and
// the table says so. Searching across all pages is the register's own search box.
// The section is the prototype's ai-table: a bar (title, the register's own search form, column tools), chips, the
// table, and the register's pager as `foot`. The server parts arrive as nodes so the page stays a server component.
export function DataTable({ tableId, columns, rows, searchable = true, label, title, tools, chips, empty, foot }: {
  tableId: string;
  columns: string[];
  rows: TableRow[];
  searchable?: boolean;
  label: string;
  title?: ReactNode;
  tools?: ReactNode;
  chips?: ReactNode;
  empty?: ReactNode;
  foot?: ReactNode;
}) {
  const t = useTranslations("table");
  const [hidden, setHidden] = useState<number[]>([]);
  const [filters, setFilters] = useState<string[]>(() => columns.map(() => ""));
  const [filtering, setFiltering] = useState(false);
  const [open, setOpen] = useState<string[]>([]);
  const [colMenu, setColMenu] = useState(false);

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
    <section className="ai-table" aria-label={label}>
      <div className="ai-table-bar">
        {title}
        <div className="ai-row" style={{ flex: "1 1 auto", justifyContent: "flex-end", flexWrap: "wrap" }}>
          {tools}
          {rows.length ? (
            <>
              <button type="button" className="ai-tbtn" aria-pressed={filtering} aria-label={t("columnFilter")} title={t("columnFilter")} onClick={() => setFiltering((v) => !v)}>
                <Filter className="ai-icon" aria-hidden />
              </button>
              <div className="ai-pop-wrap">
                <button type="button" className="ai-tbtn" aria-label={t("columns")} title={t("columns")} aria-expanded={colMenu} onClick={() => setColMenu((v) => !v)}>
                  <Columns3 className="ai-icon" aria-hidden />
                </button>
                {/* Drawn only while open: the prototype lets the table overflow while a menu is in it. */}
                {colMenu ? <div role="group" aria-label={t("columns")} className="ai-menu ai-colmenu">
                  <div className="ai-menu-h">{t("columns")}</div>
                  {columns.map((c, i) => (
                    <label key={c} className="ai-menu-i">
                      <input type="checkbox" className="ai-check" checked={!hidden.includes(i)} onChange={() => toggle(i)} />
                      {c}
                    </label>
                  ))}
                </div> : null}
              </div>
            </>
          ) : null}
        </div>
      </div>
      {chips}
      {anyFilter ? (
        <div className="ai-chips">
          <button type="button" className="ai-link-btn" onClick={() => setFilters(columns.map(() => ""))}>{t("clearColumnFilters")}</button>
        </div>
      ) : null}
      <div className="ai-table-scroll">
        <table>
          <thead>
            <tr>
              <th className="ai-th-icon"><span className="sr-only">{t("expand")}</span></th>
              {visible.map((i) => (
                <th key={columns[i]} scope="col">{columns[i]}</th>
              ))}
            </tr>
            {filtering ? (
              <tr>
                <th />
                {visible.map((i) => (
                  <th key={columns[i]}>
                    <input
                      value={filters[i]}
                      onChange={(e) => setFilters((cur) => cur.map((v, j) => (j === i ? e.target.value : v)))}
                      aria-label={t("filterColumn", { column: columns[i] })}
                      placeholder={t("filterPlaceholder")}
                      className="ai-input"
                      style={{ height: 30, minWidth: 96 }}
                    />
                  </th>
                ))}
              </tr>
            ) : null}
          </thead>
          <tbody>
            {shown.length === 0 ? (
              <tr>
                <td colSpan={visible.length + 1} className="ai-table-empty">
                  <div>{rows.length ? t("noMatchOnPage") : empty}</div>
                </td>
              </tr>
            ) : null}
            {shown.map((r) => {
              const isOpen = open.includes(r.id);
              return (
                <RowGroup key={r.id}>
                  <tr className={isOpen ? "ai-tr-open" : undefined}>
                    <td className="ai-td-icon">
                      <button
                        type="button"
                        className="ai-expand"
                        aria-expanded={isOpen}
                        aria-label={t("expandRow")}
                        onClick={() => setOpen((cur) => (isOpen ? cur.filter((x) => x !== r.id) : [...cur, r.id]))}
                      >
                        <ChevronDown size={16} aria-hidden className={isOpen ? "" : "-rotate-90 rtl:rotate-90"} />
                      </button>
                    </td>
                    {visible.map((i) => (
                      <td key={columns[i]}>{r.cells[i]}</td>
                    ))}
                  </tr>
                  {isOpen ? (
                    <tr className="ai-tr-detail">
                      <td colSpan={visible.length + 1}>
                        <dl className="ai-detail kv">
                          {columns.map((c, i) => (
                            <div key={c} style={{ display: "contents" }}>
                              <dt>{c}</dt>
                              <dd>{r.cells[i]}</dd>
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
      </div>
      {rows.length ? <p className="ai-field-hint" style={{ padding: "8px 16px 0" }}>{searchable ? t("pageOnly") : t("pageOnlyNoSearch")}</p> : null}
      {foot}
    </section>
  );
}

function RowGroup({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
