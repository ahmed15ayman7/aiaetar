"use client";

import { ChevronDown, LayoutDashboard, LogOut, Menu, Settings } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { visibleSections } from "@/lib/navigation";
import { LanguageSwitch } from "./language-switch";
import { ThemeSwitch } from "./theme-switch";
import type { Theme } from "@/lib/theme";

type User = { name: string; email: string; role: string };

// The prototype's dashboard shell (docs/design/prototype app.js "Shell", "Header"; ds "Sidebar"), class for class.
// The UI hides what a role can't use; the backend is what enforces it (admin/CLAUDE.md).
export function Shell({ permissions, user, theme, children }: { permissions: string[]; user: User; theme: Theme; children: ReactNode }) {
  const t = useTranslations("nav");
  const app = useTranslations("app");
  const auth = useTranslations("auth");
  const pathname = usePathname();
  const [menu, setMenu] = useState(false);
  const [account, setAccount] = useState(false);
  const actions = useRef<HTMLDivElement>(null);

  const items = [{ id: "home", href: "/", icon: LayoutDashboard }, ...visibleSections(permissions)];
  const active = [...items].reverse().find((i) => (i.href === "/" ? pathname === "/" : pathname.startsWith(i.href)));
  const initial = user.name.trim().charAt(0) || "?";

  useEffect(() => {
    const out = (e: MouseEvent) => { if (!actions.current?.contains(e.target as Node)) setAccount(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") { setAccount(false); setMenu(false); } };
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
          <div className="hdr-actions" ref={actions} style={{ marginInlineStart: "auto" }}>
            <LanguageSwitch />
            <ThemeSwitch theme={theme} />
            <span className="hdr-sep" aria-hidden />
            <button type="button" className="user-chip" aria-expanded={account} aria-haspopup="menu" aria-label={t("account")} onClick={() => setAccount(!account)}>
              <span className="av">{initial}</span>
              <span className="uc-t"><b>{user.name}</b><small>{user.role}</small></span>
              <ChevronDown className="ai-icon" aria-hidden />
            </button>
            {account ? (
              <div className="pop menu" role="menu">
                <div className="menu-h">
                  <span className="av lg">{initial}</span>
                  <div><b>{user.name}</b><small className="ai-mono">{user.email}</small></div>
                </div>
                {permissions.includes("users.manage") ? (
                  <Link role="menuitem" className="menu-i" href="/users" onClick={() => setAccount(false)}>
                    <Settings className="ai-icon" aria-hidden />{t("users")}
                  </Link>
                ) : null}
                <div className="menu-sep" role="separator" />
                <Link role="menuitem" className="menu-i danger" href="/sign-out" onClick={() => setAccount(false)}>
                  <LogOut className="ai-icon ai-flip" aria-hidden />{auth("signOut")}
                </Link>
              </div>
            ) : null}
          </div>
        </header>
        {children}
      </main>
    </div>
  );
}
