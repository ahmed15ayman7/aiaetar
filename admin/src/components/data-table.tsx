"use client";

import { ChevronDown, ClipboardCheck, Columns3, Download, EllipsisVertical, Eye, FileText, Filter, Pencil } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type MouseEvent, type ReactNode } from "react";

import { DeleteButton } from "@/components/delete-button";

// A row's ⋮ menu (the prototype's rowActions). Mostly plain data, so a server page can build it and the labels are the
// table's; "custom" carries menu items a page draws itself (a dialog, a call), each an `ai-menu-i` with role menuitem.
export type RowAction =
  | { kind: "open" | "edit" | "pdf" | "receipt" | "review"; href: string }
  | { kind: "delete"; path: string }
  | { kind: "custom"; key: string; node: ReactNode };
export type TableRow = { id: string; cells: ReactNode[]; texts: string[]; actions?: RowAction[] };

const actionIcon = { open: Eye, edit: Pencil, pdf: Download, receipt: FileText, review: ClipboardCheck };

// The register's table controls: show or hide columns (remembered per table in this browser), a text filter on each
// column, and a row expand that lists every column in full. Filters apply to the rows on the current page only, and
// the table says so. Searching across all pages is the register's own search box.
// The section is the prototype's ai-table: a bar (title, the register's own search form, column tools), chips, the
// table, and the register's pager as `foot`. The server parts arrive as nodes so the page stays a server component.
// On a phone (or wherever the columns do not fit) the rows become cards, as the prototype does: `lead` is the column
// that titles each card (the one that names the record), every other value shows under its column label.
export function DataTable({ tableId, columns, rows, searchable = true, label, title, tools, chips, empty, foot, lead = 0 }: {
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
  lead?: number;
}) {
  const t = useTranslations("table");
  const router = useRouter();
  const [hidden, setHidden] = useState<number[]>([]);
  const [filters, setFilters] = useState<string[]>(() => columns.map(() => ""));
  const [filtering, setFiltering] = useState(false);
  const [open, setOpen] = useState<string[]>([]);
  const [colMenu, setColMenu] = useState(false);
  const [rowMenu, setRowMenu] = useState<string | null>(null);
  // Cards below 640px, or below 1024px when the table's natural width does not fit (remembered while in card mode).
  // From 1024px up a table stays a table and scrolls sideways: a desktop reads registers as rows.
  const section = useRef<HTMLElement>(null);
  const natural = useRef(0);
  const [cards, setCards] = useState(false);
  useEffect(() => {
    const el = section.current;
    if (!el) return;
    const check = () => {
      const table = el.querySelector("table");
      if (!el.classList.contains("ai-cards") && table) natural.current = table.scrollWidth;
      setCards(el.clientWidth < 640 || (el.clientWidth < 1024 && natural.current > el.clientWidth + 1));
    };
    check();
    const observer = new ResizeObserver(check);
    observer.observe(el);
    return () => observer.disconnect();
  }, [rows.length, hidden.length]);
  // A save or a delete in the menu ends in router.refresh(), which sends new rows: the menu closes once that lands.
  const [menuRows, setMenuRows] = useState(rows);
  if (menuRows !== rows) {
    setMenuRows(rows);
    setRowMenu(null);
  }
  const common = useTranslations("common");

  // A row menu closes on Escape or a press outside it. The delete confirmation is a <dialog> inside the menu, so a
  // press in it keeps the menu (and the dialog) open.
  useEffect(() => {
    if (!rowMenu) return;
    const outside = (e: PointerEvent) => { if (!(e.target as Element).closest?.(".ai-rowmenu-wrap, dialog")) setRowMenu(null); };
    const escape = (e: KeyboardEvent) => { if (e.key === "Escape" && !document.querySelector("dialog[open]")) setRowMenu(null); };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => { document.removeEventListener("pointerdown", outside); document.removeEventListener("keydown", escape); };
  }, [rowMenu]);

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

  // Pressing a row opens its record, like the menu's "open". Its own controls keep their job, and selecting text to
  // copy is not a press. The keyboard has the menu and the links in the row.
  function openRow(event: MouseEvent, row: TableRow) {
    const target = row.actions?.find((a) => a.kind === "open");
    if (!target || !("href" in target) || (event.target as Element).closest("a, button, input, select, label, dialog, .ai-menu, .ai-td-icon") || getSelection()?.toString()) return;
    router.push(target.href);
  }

  const visible = useMemo(() => columns.map((_, i) => i).filter((i) => !hidden.includes(i)), [columns, hidden]);
  const shown = rows.filter((r) => filters.every((f, i) => !f.trim() || r.texts[i]?.toLowerCase().includes(f.trim().toLowerCase())));
  const anyFilter = filters.some((f) => f.trim());
  const hasActions = rows.some((r) => r.actions?.length);
  const span = visible.length + 1 + (hasActions ? 1 : 0);

  return (
    <section ref={section} className={`ai-table${cards ? " ai-cards" : ""}`} aria-label={label}>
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
              {hasActions ? <th className="ai-th-icon"><span className="sr-only">{t("actions")}</span></th> : null}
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
                {hasActions ? <th /> : null}
              </tr>
            ) : null}
          </thead>
          <tbody>
            {shown.length === 0 ? (
              <tr>
                <td colSpan={span} className="ai-table-empty">
                  <div>{rows.length ? t("noMatchOnPage") : empty}</div>
                </td>
              </tr>
            ) : null}
            {shown.map((r) => {
              const isOpen = open.includes(r.id);
              return (
                <RowGroup key={r.id}>
                  <tr className={isOpen ? "ai-tr-open" : undefined} onClick={(e) => openRow(e, r)}
                    style={r.actions?.some((a) => a.kind === "open") ? { cursor: "pointer" } : undefined}>
                    <td className="ai-td-icon ai-td-exp">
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
                      <td key={columns[i]} className={i === lead ? "ai-td-lead" : undefined} data-label={columns[i]}>{r.cells[i]}</td>
                    ))}
                    {hasActions ? (
                      <td className="ai-td-icon ai-td-act">
                        {r.actions?.length ? (
                          <div className="ai-pop-wrap ai-rowmenu-wrap">
                            <button type="button" className="ai-tbtn sm" aria-label={t("rowActions")} title={t("rowActions")} aria-haspopup="menu" aria-expanded={rowMenu === r.id}
                              onClick={() => setRowMenu(rowMenu === r.id ? null : r.id)}>
                              <EllipsisVertical className="ai-icon" aria-hidden />
                            </button>
                            {rowMenu === r.id ? (
                              <div className="ai-menu ai-rowmenu" role="menu">
                                {r.actions.map((a) => {
                                  if (a.kind === "delete") return <DeleteButton key="delete" path={a.path} item />;
                                  if (a.kind === "custom") return <div key={a.key} style={{ display: "contents" }}>{a.node}</div>;
                                  const Icon = actionIcon[a.kind];
                                  const label = a.kind === "edit" ? common("edit") : t(a.kind);
                                  return a.kind === "pdf" || a.kind === "receipt" ? (
                                    <a key={a.kind} role="menuitem" className="ai-menu-i" href={a.href} {...(a.kind === "pdf" ? { download: true } : { target: "_blank", rel: "noreferrer" })}>
                                      <Icon className="ai-icon" aria-hidden />{label}
                                    </a>
                                  ) : (
                                    <Link key={a.kind} role="menuitem" className="ai-menu-i" href={a.href}><Icon className="ai-icon" aria-hidden />{label}</Link>
                                  );
                                })}
                              </div>
                            ) : null}
                          </div>
                        ) : null}
                      </td>
                    ) : null}
                  </tr>
                  {isOpen ? (
                    <tr className="ai-tr-detail">
                      <td colSpan={span}>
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
