"use client";

import type { LucideIcon } from "lucide-react";
import { Award, Search, Upload } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";

import { visibleSections } from "@/lib/navigation";

type Item = { g: string; icon: LucideIcon; label: string; hint?: string; href: string };

// Registers that take a free-text search (`q`), with the permission that opens them.
const SEARCHABLE: { id: string; href: string; anyOf: string }[] = [
  { id: "certificates", href: "/certificates", anyOf: "certificates.view" },
  { id: "documents", href: "/documents", anyOf: "documents.view" },
  { id: "facilities", href: "/facilities", anyOf: "facilities.view" },
];

// The prototype's quick search (app.js "CommandPalette"): sections and actions the role can open, and with a query,
// a search of each register the role can read. It only navigates; each register does the searching.
export function CommandSearch({ permissions, onClose }: { permissions: string[]; onClose: () => void }) {
  const t = useTranslations("search");
  const nav = useTranslations("nav");
  const issue = useTranslations("issue");
  const bulk = useTranslations("bulkIssue");
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [sel, setSel] = useState(0);
  useEffect(() => input.current?.focus(), []);

  const q = query.trim();
  const items: Item[] = [
    ...visibleSections(permissions).map((s) => ({ g: t("sections"), icon: s.icon, label: nav(s.id), href: s.href })),
    ...(permissions.includes("certificates.draft")
      ? [
          { g: t("actions"), icon: Award, label: issue("open"), href: "/certificates/new" },
          { g: t("actions"), icon: Upload, label: bulk("title"), href: "/certificates/bulk" },
        ]
      : []),
  ].filter((i) => !q || i.label.toLowerCase().includes(q.toLowerCase()));
  if (q) {
    for (const s of SEARCHABLE.filter((x) => permissions.includes(x.anyOf)))
      items.push({ g: t("registers"), icon: Search, label: t("searchIn", { section: nav(s.id), q }), href: `${s.href}?q=${encodeURIComponent(q)}` });
  }
  const list = items.slice(0, 14);
  const cur = Math.min(sel, Math.max(0, list.length - 1));
  const pick = (i: Item) => { onClose(); router.push(i.href); };
  const key = (e: KeyboardEvent) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setSel(Math.min(cur + 1, list.length - 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setSel(Math.max(cur - 1, 0)); }
    else if (e.key === "Enter" && list[cur]) { e.preventDefault(); pick(list[cur]); }
    else if (e.key === "Escape") onClose();
  };

  return (
    <div className="overlay" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="cmd" role="dialog" aria-modal="true" aria-label={t("title")}>
        <div className="cmd-in">
          <Search className="ai-icon" aria-hidden />
          <input ref={input} value={query} placeholder={t("placeholder")} aria-label={t("title")} role="combobox" aria-expanded aria-controls="cmd-list"
            aria-activedescendant={list[cur] ? `cmd-${cur}` : undefined} onChange={(e) => { setQuery(e.target.value); setSel(0); }} onKeyDown={key} />
          <kbd className="ai-mono small muted">Esc</kbd>
        </div>
        <div className="cmd-list" id="cmd-list" role="listbox">
          {list.length ? list.map((i, n) => (
            <div key={`${i.g}${i.href}`} style={{ display: "contents" }}>
              {n === 0 || list[n - 1].g !== i.g ? <div className="cmd-g">{i.g}</div> : null}
              <button id={`cmd-${n}`} type="button" role="option" aria-selected={n === cur} className="cmd-i" onMouseEnter={() => setSel(n)} onClick={() => pick(i)}>
                <i.icon className="ai-icon" aria-hidden /><span>{i.label}</span>{i.hint ? <small>{i.hint}</small> : null}
              </button>
            </div>
          )) : <div className="cmd-empty">{t("empty")}</div>}
        </div>
      </div>
    </div>
  );
}
