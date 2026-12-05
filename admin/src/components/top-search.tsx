"use client";

import { Search } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";

import { visibleSections } from "@/lib/navigation";

// The walkthrough's top-bar search: a ctrl-K field that jumps to a section or a page. There is no backend search
// endpoint yet, so it navigates the dashboard's own pages and its placeholder says so - it never pretends to have
// searched records.
export function TopSearch({ permissions }: { permissions: string[] }) {
  const t = useTranslations("common");
  const nav = useTranslations("nav");
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [cursor, setCursor] = useState(0);
  const input = useRef<HTMLInputElement>(null);

  const pages = useMemo(
    () => [{ id: "home", href: "/", label: nav("home") }, ...visibleSections(permissions).map((s) => ({ id: s.id, href: s.href, label: nav(s.id) }))],
    [permissions, nav],
  );
  const matches = pages.filter((p) => p.label.toLowerCase().includes(query.trim().toLowerCase()));

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setQuery("");
        setCursor(0);
        setOpen((v) => !v);
      }
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Focus the field when the palette opens; the query is reset where it is opened.
  useEffect(() => {
    if (open) input.current?.focus();
  }, [open]);

  const go = (href: string) => {
    setOpen(false);
    router.push(href);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => { setQuery(""); setCursor(0); setOpen(true); }}
        className="flex h-9 w-full max-w-md items-center gap-2 rounded-md border border-line-strong bg-field px-3 text-sm text-ink-muted hover:text-ink"
      >
        <Search size={15} aria-hidden />
        <span className="flex-1 text-start">{t("searchPages")}</span>
        <kbd className="rounded border border-line px-1.5 py-0.5 font-mono text-[11px] text-ink-muted">ctrl K</kbd>
      </button>
      {open ? (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-navy/70 p-6 pt-24" role="presentation" onClick={() => setOpen(false)}>
          <div role="dialog" aria-modal="true" aria-label={t("searchPages")} className="w-full max-w-xl rounded-xl bg-surface p-3 shadow-dialog" onClick={(e) => e.stopPropagation()}>
            <input
              ref={input}
              value={query}
              onChange={(e) => { setQuery(e.target.value); setCursor(0); }}
              onKeyDown={(e) => {
                if (e.key === "ArrowDown") { e.preventDefault(); setCursor((c) => Math.min(c + 1, matches.length - 1)); }
                if (e.key === "ArrowUp") { e.preventDefault(); setCursor((c) => Math.max(c - 1, 0)); }
                if (e.key === "Enter" && matches[cursor]) { e.preventDefault(); go(matches[cursor].href); }
              }}
              role="combobox"
              aria-expanded="true"
              aria-controls="palette-list"
              aria-autocomplete="list"
              aria-activedescendant={matches[cursor] ? `palette-${matches[cursor].id}` : undefined}
              aria-label={t("searchPages")}
              placeholder={t("searchPages")}
              className="h-11 w-full rounded-md border border-line-strong bg-field px-3 text-[15px] text-ink placeholder:text-ink-muted"
            />
            <ul id="palette-list" role="listbox" aria-label={t("searchPages")} className="mt-2 max-h-80 overflow-auto">
              {matches.map((p, i) => (
                <li
                  key={p.id}
                  id={`palette-${p.id}`}
                  role="option"
                  aria-selected={i === cursor}
                  data-active={i === cursor ? "true" : undefined}
                  onClick={() => go(p.href)}
                  onMouseEnter={() => setCursor(i)}
                  className={`flex w-full cursor-pointer items-center justify-between rounded-md px-3 py-2 text-sm ${i === cursor ? "bg-surface-sunken text-ink" : "text-ink-muted"}`}
                >
                  <span>{p.label}</span>
                  <span className="font-mono text-xs text-ink-muted">{p.href}</span>
                </li>
              ))}
              {matches.length === 0 ? <li role="presentation" className="px-3 py-6 text-center text-sm text-ink-muted">{t("noMatches")}</li> : null}
            </ul>
          </div>
        </div>
      ) : null}
    </>
  );
}
