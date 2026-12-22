"use client";

import type { LucideIcon } from "lucide-react";
import { ChevronDown, ChevronLeft, KeyRound, LayoutDashboard, LogOut, Menu, Search, Settings } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { Fragment, useEffect, useRef, useState, type ReactNode } from "react";

import { sidebar, visibleSections } from "@/lib/navigation";
import { AssistantWidget } from "./assistant-widget";
import { CommandSearch } from "./command-search";
import { EnvironmentSwitch } from "./environment-switch";
import { LanguageSwitch } from "./language-switch";
import { ThemeSwitch } from "./theme-switch";
import type { DataEnvironment } from "@/lib/environment";
import type { Theme } from "@/lib/theme";

type User = { name: string; email: string; role: string };

// The prototype's dashboard shell (docs/design/prototype app.js "Shell", "Header"; ds "Sidebar"), class for class.
// The UI hides what a role can't use; the backend is what enforces it (admin/CLAUDE.md).
// `bell` is the server-rendered notifications menu (its feed is pushed live); `counts` feed the sidebar badges.
// `environment` is null when the deployment has no test database (and the user isn't still switched to one).
export function Shell({ permissions, user, theme, bell, demo, environment = null, counts = {}, children }: { permissions: string[]; user: User; theme: Theme; bell: ReactNode; demo?: ReactNode; environment?: DataEnvironment | null; counts?: Partial<Record<"approvals", number>>; children: ReactNode }) {
  const t = useTranslations("nav");
  const app = useTranslations("app");
  const auth = useTranslations("auth");
  const search = useTranslations("search");
  const env = useTranslations("environment");
  const pathname = usePathname();
  const [menu, setMenu] = useState(false);
  const [pop, setPop] = useState<"user" | null>(null);
  const [finding, setFinding] = useState(false);
  const actions = useRef<HTMLDivElement>(null);

  const items = [{ id: "home", href: "/" }, ...visibleSections(permissions)];
  const active = [...items].reverse().find((i) => (i.href === "/" ? pathname === "/" : pathname.startsWith(i.href)));
  // A department is open while the person is in it, unless they opened or closed it themselves.
  const [toggled, setToggled] = useState<Record<string, boolean>>({});
  const initial = user.name.trim().charAt(0) || "?";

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

  const link = (id: string, href: string, Icon?: LucideIcon, n?: number) => (
    <Link key={id} href={href} className="ai-side-item" aria-current={active?.id === id ? "page" : undefined}>
      {Icon ? <Icon className="ai-icon" aria-hidden /> : null}
      {t(id)}
      {n ? <span className="ai-badge ai-badge-pending ai-mono" style={{ marginInlineStart: "auto" }}>{n}</span> : null}
    </Link>
  );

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
            {link("home", "/", LayoutDashboard)}
            {sidebar(permissions).map((item, i, all) => {
              const open = toggled[item.id] ?? (active?.id === item.id || item.children.some((c) => c.id === active?.id));
              const Chevron = open ? ChevronDown : ChevronLeft;
              return (
                <Fragment key={item.id}>
                  {item.group && item.group !== all[i - 1]?.group ? <span className="side-h">{t(`groups.${item.group}`)}</span> : null}
                  {item.children.length ? (
                    <>
                      <div className="side-dept">
                        {link(item.id, item.href, item.icon)}
                        <button type="button" aria-expanded={open} aria-label={t("departmentPages", { name: t(item.id) })}
                          onClick={(e) => { e.stopPropagation(); setToggled({ ...toggled, [item.id]: !open }); }}>
                          <Chevron className={`ai-icon${open ? "" : " ltr:-scale-x-100"}`} aria-hidden />
                        </button>
                      </div>
                      {open ? <div className="side-sub">{item.children.map((c) => link(c.id, c.href))}</div> : null}
                    </>
                  ) : link(item.id, item.href, item.icon, item.count ? counts[item.count] : undefined)}
                </Fragment>
              );
            })}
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
            {environment ? <EnvironmentSwitch current={environment} /> : null}
            <LanguageSwitch />
            <ThemeSwitch theme={theme} />
            {demo}
            {bell}
            <span className="hdr-sep" aria-hidden />
            <button type="button" className="user-chip" aria-expanded={pop === "user"} aria-haspopup="menu" aria-label={t("account")} onClick={() => setPop(pop === "user" ? null : "user")}>
              <span className="av">{initial}</span>
              <span className="uc-t"><b>{user.name}</b><small>{user.role}</small></span>
              <ChevronDown className="ai-icon" aria-hidden />
            </button>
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
                <Link role="menuitem" className="menu-i" href="/passkeys" onClick={() => setPop(null)}>
                  <KeyRound className="ai-icon" aria-hidden />{t("passkeys")}
                </Link>
                <div className="menu-sep" role="separator" />
                <Link role="menuitem" className="menu-i danger" href="/sign-out" onClick={() => setPop(null)}>
                  <LogOut className="ai-icon ai-flip" aria-hidden />{auth("signOut")}
                </Link>
              </div>
            ) : null}
          </div>
        </header>
        {environment === "test" ? <p className="env-banner" role="status">{env("banner")}</p> : null}
        {children}
      </main>
      <AssistantWidget />
      {finding ? <CommandSearch permissions={permissions} onClose={() => setFinding(false)} /> : null}
    </div>
  );
}
