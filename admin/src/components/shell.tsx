"use client";

import { Bell, ChevronDown, LayoutDashboard, LogOut, Menu, Search, Settings } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { visibleSections } from "@/lib/navigation";
import { CommandSearch } from "./command-search";
import { LanguageSwitch } from "./language-switch";
import { ThemeSwitch } from "./theme-switch";
import type { Theme } from "@/lib/theme";

type User = { name: string; email: string; role: string };
export type Waiting = { label: string; count: number; href: string };

// The prototype's dashboard shell (docs/design/prototype app.js "Shell", "Header"; ds "Sidebar"), class for class.
// The UI hides what a role can't use; the backend is what enforces it (admin/CLAUDE.md).
export function Shell({ permissions, user, theme, waiting, children }: { permissions: string[]; user: User; theme: Theme; waiting: Waiting[]; children: ReactNode }) {
  const t = useTranslations("nav");
  const app = useTranslations("app");
  const auth = useTranslations("auth");
  const search = useTranslations("search");
  const pathname = usePathname();
  const [menu, setMenu] = useState(false);
  const [pop, setPop] = useState<"user" | "notes" | null>(null);
  const [finding, setFinding] = useState(false);
  const actions = useRef<HTMLDivElement>(null);

  const items = [{ id: "home", href: "/", icon: LayoutDashboard }, ...visibleSections(permissions)];
  const active = [...items].reverse().find((i) => (i.href === "/" ? pathname === "/" : pathname.startsWith(i.href)));
  const initial = user.name.trim().charAt(0) || "?";
  const unread = waiting.reduce((a, w) => a + w.count, 0);

  useEffect(() => {
    const out = (e: MouseEvent) => { if (!actions.current?.contains(e.target as Node)) setPop(null); };
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") { setPop(null); setMenu(false); }
      if (e.key.toLowerCase() === "k" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); setFinding(true); }
    };
    document.addEventListener("mousedown", out);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", out); document.removeEventListener("keydown", esc); };
  }, []);

  return (
    <div className="shell">
      <div className={`side-wrap${menu ? " open" : ""}`} onClick={(e) => { if (e.target === e.currentTarget) setMenu(false); }}>
        <aside className="ai-side">
          <div className="ai-side-brand">
            <Image src="/seal.png" alt="" width={36} height={36} priority />
            <div className="ai-side-id">
              <b>{app("name")}</b>
              <span className="ai-side-inst">{app("institute")}</span>
            </div>
            <span className="ai-side-tag">{app("tag")}</span>
          </div>
          <nav aria-label={t("sections")} onClick={() => setMenu(false)}>
            {items.map(({ id, href, icon: Icon }) => (
              <Link key={id} href={href} className="ai-side-item" aria-current={active?.id === id ? "page" : undefined}>
                <Icon className="ai-icon" aria-hidden />
                {t(id)}
              </Link>
            ))}
          </nav>
          <div className="ai-side-user">
            <span className="ai-avatar" aria-hidden>{initial}</span>
            <div>{user.name}<small>{user.role}</small></div>
          </div>
        </aside>
      </div>

      <main>
        <header className="hdr">
          <button type="button" className="hbtn menu-btn" aria-label={t("menu")} title={t("menu")} onClick={() => setMenu(true)}>
            <Menu className="ai-icon" aria-hidden />
          </button>
          <div className="hdr-title">
            <span className="hdr-eyebrow">{app("name")} · {app("tag")}</span>
            <b>{t(active?.id ?? "home")}</b>
          </div>
          <button type="button" className="searchbox" onClick={() => setFinding(true)} aria-label={search("title")}>
            <Search className="ai-icon" aria-hidden />
            <span className="sb-t">{search("placeholder")}</span>
            <span className="sb-s">{search("short")}</span>
            <kbd>Ctrl K</kbd>
          </button>
          <div className="hdr-actions" ref={actions}>
            <button type="button" className="hbtn search-icon" aria-label={search("title")} title={search("title")} onClick={() => setFinding(true)}>
              <Search className="ai-icon" aria-hidden />
            </button>
            <LanguageSwitch />
            <ThemeSwitch theme={theme} />
            <button type="button" className="hbtn" aria-label={unread ? `${t("notifications")} (${unread})` : t("notifications")} title={t("notifications")}
              aria-expanded={pop === "notes"} onClick={() => setPop(pop === "notes" ? null : "notes")}>
              <Bell className="ai-icon" aria-hidden />
              {unread ? <span className="hbadge ai-mono" aria-hidden>{unread}</span> : null}
            </button>
            <span className="hdr-sep" aria-hidden />
            <button type="button" className="user-chip" aria-expanded={pop === "user"} aria-haspopup="menu" aria-label={t("account")} onClick={() => setPop(pop === "user" ? null : "user")}>
              <span className="av">{initial}</span>
              <span className="uc-t"><b>{user.name}</b><small>{user.role}</small></span>
              <ChevronDown className="ai-icon" aria-hidden />
            </button>
            {pop === "notes" ? (
              <div className="pop">
                <section className="ai-notes" aria-label={t("notifications")}>
                  <div className="ai-notes-head">
                    <span className="ai-row"><Bell className="ai-icon" aria-hidden />{t("notifications")}</span>
                    {unread ? <span className="ai-badge ai-badge-pending">{t("waitingCount", { count: unread })}</span> : null}
                  </div>
                  {waiting.filter((w) => w.count).map((w) => (
                    <Link key={w.href} href={w.href} className="ai-note ai-note-unread ai-note-btn" onClick={() => setPop(null)}>
                      <span className="ai-note-dot" aria-hidden />
                      <div><b>{w.label}</b><p>{t("waitingCount", { count: w.count })}</p></div>
                    </Link>
                  ))}
                  {unread ? null : <div className="ai-note"><span className="ai-note-dot" aria-hidden /><div><p>{t("nothingWaiting")}</p></div></div>}
                </section>
              </div>
            ) : null}
            {pop === "user" ? (
              <div className="pop menu" role="menu">
                <div className="menu-h">
                  <span className="av lg">{initial}</span>
                  <div><b>{user.name}</b><small className="ai-mono">{user.email}</small></div>
                </div>
                {permissions.includes("users.manage") ? (
                  <Link role="menuitem" className="menu-i" href="/users" onClick={() => setPop(null)}>
                    <Settings className="ai-icon" aria-hidden />{t("users")}
                  </Link>
                ) : null}
                <div className="menu-sep" role="separator" />
                <Link role="menuitem" className="menu-i danger" href="/sign-out" onClick={() => setPop(null)}>
                  <LogOut className="ai-icon ai-flip" aria-hidden />{auth("signOut")}
                </Link>
              </div>
            ) : null}
          </div>
        </header>
        {children}
      </main>
      {finding ? <CommandSearch permissions={permissions} onClose={() => setFinding(false)} /> : null}
    </div>
  );
}
