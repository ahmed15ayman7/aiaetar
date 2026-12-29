"use client";

import { AlertTriangle, Award, Bell, Bot, BookOpen, Building2, ChevronDown, Gauge, GraduationCap, History, Inbox, Languages, LayoutDashboard, LogOut, Menu as Burger, Moon, Search, Sun, Users, Wallet, type LucideIcon } from "lucide-react";
import Image from "next/image";
import Link, { useLinkStatus } from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useLayoutEffect, useRef, useState, useTransition, type KeyboardEvent as ReactKeyboardEvent, type MouseEvent, type ReactNode } from "react";

import { useAction } from "@/components/form";
import { setLocale } from "@/i18n/actions";
import { api } from "@/lib/api";
import { canOpen, dueSoon, manages, plain, portalGroups, portalHref, portalSections, type Portal, type PortalFinding, type PortalSection, type PortalTask, type PortalTraining } from "@/lib/portal";
import { setTheme } from "@/lib/theme-actions";

import { Tips } from "./charts";
import { Avatar, Late, Menu, OpenSections, still, vars } from "./kit";

export const sectionIcon: Record<PortalSection, LucideIcon> = {
  home: LayoutDashboard, readiness: Gauge, findings: AlertTriangle, badges: Award, assistant: Bot, guides: BookOpen,
  training: GraduationCap, requests: Inbox, payments: Wallet, users: Users, facility: Building2, activity: History,
};

// Where each kind of task is done.
export const taskHref = (task: PortalTask) =>
  task.kind === "Finding" ? `/portal/findings?open=${task.id}` : task.kind === "Badge" ? "/portal/badges" : `/portal/payments?pay=${task.id}`;
export const taskSection = { Finding: "findings", Badge: "badges", Payment: "payments" } as const;
export const taskTone = { Finding: "bad", Badge: "warn", Payment: "wait" } as const;

const INTRO = "aiaetar-portal-intro";

export function PortalShell({ portal, user, tasks, openFindings, children }: { portal: Portal; user: { name: string; email: string }; tasks: PortalTask[]; openFindings: number; children: ReactNode }) {
  const t = useTranslations("portal");
  const auth = useTranslations("auth");
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();
  const signOut = useAction();
  const [, startTransition] = useTransition();
  const [side, setSide] = useState(false);
  const [finding, setFinding] = useState(false);
  const alerts = dueSoon(tasks);
  const current = portalSections.find((s) => portalHref(s) === pathname);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === "k" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); setFinding(true); }
      if (e.key === "Escape") setSide(false);
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, []);

  function switchTheme(e: MouseEvent) {
    const root = document.documentElement;
    const pinned = root.dataset.theme;
    const dark = pinned === "dark" || (pinned !== "light" && matchMedia("(prefers-color-scheme: dark)").matches);
    const next = dark ? "light" : "dark";
    const change = () => { root.dataset.theme = next; };
    root.style.setProperty("--cx", `${e.clientX}px`);
    root.style.setProperty("--cy", `${e.clientY}px`);
    if (!document.startViewTransition || still()) change();
    else {
      root.dataset.vt = "theme";
      void document.startViewTransition(change).finished.finally(() => { delete root.dataset.vt; });
    }
    void setTheme(next);
  }

  const languageLabel = locale === "ar" ? "English" : "العربية";
  return (
    <OpenSections value={portal.sections}>
    <div className="fp">
      <Intro />
      <div className="fp-shell">
        <div className={`fp-side${side ? " fp-open" : ""}`} onClick={(e) => { if (e.target === e.currentTarget || (e.target as Element).closest("a")) setSide(false); }}>
          <aside>
            <div className="fp-brand"><Image src="/img/seal.webp" alt="AIAETAR" width={50} height={50} unoptimized /><div><b>{portal.facility}</b>{portal.holding ? <small>{portal.holding}</small> : null}</div></div>
            <nav aria-label={t("sections")}>
              {Object.entries(portalGroups).map(([group, sections]) => {
                const shown = sections.filter((s) => canOpen(portal, s));
                return shown.length ? (
                  <div key={group}>
                    <h2>{t(`groups.${group}`)}</h2>
                    {shown.map((s) => (
                      <Link key={s} href={portalHref(s)} aria-current={s === current ? "page" : undefined}>
                        <NavIcon section={s} />{t(`nav.${s === "training" && portal.role === "Employee" ? "myTraining" : s}`)}
                        {s === "findings" && openFindings ? <em>{openFindings}</em> : null}
                      </Link>
                    ))}
                  </div>
                ) : null;
              })}
            </nav>
            <p className="fp-by">{t("by")}</p>
          </aside>
        </div>
        <div className="fp-mainw">
          <header className="fp-hdr">
            <button type="button" className="fp-ib fp-burger" aria-label={t("menu")} aria-expanded={side} onClick={() => setSide(true)}><Burger className="fp-i" /></button>
            <button type="button" className="fp-find0" aria-label={t("search")} onClick={() => setFinding(true)}><Search className="fp-i" /><span>{t("search")}</span><kbd>Ctrl K</kbd></button>
            <span className="fp-grow" />
            <button type="button" className="fp-ib" aria-label={languageLabel} title={languageLabel} onClick={() => startTransition(async () => { await setLocale(locale === "ar" ? "en" : "ar"); router.refresh(); })}><Languages className="fp-i" /></button>
            <button type="button" className="fp-ib" aria-label={t("theme")} title={t("theme")} onClick={switchTheme}><Sun className="fp-i fp-sun" /><Moon className="fp-i fp-moon" /></button>
            {canOpen(portal, "home") ? (
              <Menu wide button={(props) => <button type="button" className="fp-ib" aria-label={t("alerts", { count: alerts.length })} {...props}><Bell className="fp-i" />{alerts.length ? <em className="fp-dot">{alerts.length}</em> : null}</button>}>
                {(close) => (
                  <>
                    <h2>{t("alertsTitle")}</h2>
                    {alerts.length ? alerts.map((a) => {
                      const Icon = sectionIcon[taskSection[a.kind]];
                      return (
                        <Link className="fp-o" key={a.kind + a.id} href={taskHref(a)} onClick={close}>
                          <span className={`fp-sq fp-${taskTone[a.kind]}`}><Icon className="fp-i" /></span>
                          <span className="fp-grow"><b>{t(`task.${a.kind}`, { title: a.title })}</b><Late iso={a.dueOn!} /></span>
                        </Link>
                      );
                    }) : <p className="fp-empty">{t("noAlerts")}</p>}
                  </>
                )}
              </Menu>
            ) : null}
            <Menu button={(props) => <button type="button" className="fp-who" aria-label={t("account")} {...props}><Avatar name={user.name} /><span className="fp-wt"><b>{user.name}</b><small>{t(`role.${portal.role}`)}</small></span><ChevronDown className="fp-i" /></button>}>
              {() => (
                <>
                  <h2>{user.name}</h2>
                  <p className="fp-hint" style={{ padding: "0 12px 8px" }}><bdi>{user.email}</bdi>{portal.department ? <><br />{portal.department}</> : null}</p>
                  <hr />
                  <button type="button" className="fp-o" disabled={signOut.busy} onClick={() => void signOut.run(() => api.session("logout"), null, () => { sessionStorage.removeItem(INTRO); router.replace("/portal/login"); router.refresh(); })}>
                    <span className="fp-sq"><LogOut className="fp-i fp-flip" /></span><b>{auth("signOut")}</b>
                  </button>
                </>
              )}
            </Menu>
          </header>
          {children}
        </div>
      </div>
      {finding ? <Finder portal={portal} close={() => setFinding(false)} /> : null}
      <Tips />
    </div>
    </OpenSections>
  );
}

// The page being opened shows a spinner on its own link until it arrives.
function NavIcon({ section }: { section: PortalSection }) {
  const { pending } = useLinkStatus();
  const Icon = sectionIcon[section];
  return pending ? <span className="fp-spin" style={{ width: 18, height: 18 }} /> : <Icon className="fp-i" />;
}

// The opening, once after signing in: the seal, sixty-two ticks around it, then the page through a closing circle.
function Intro() {
  const t = useTranslations("portal.intro");
  const [stage, setStage] = useState<"off" | "on" | "out">("off");
  useLayoutEffect(() => {
    if (sessionStorage.getItem(INTRO) || still()) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- only the browser knows whether it has played; before paint, so the page never flashes under it
    setStage("on");
  }, []);
  useEffect(() => {
    if (stage === "off") return;
    sessionStorage.setItem(INTRO, "1");
    const timer = setTimeout(() => setStage(stage === "on" ? "out" : "off"), stage === "on" ? 2100 : 700);
    const skip = () => setStage("out");
    if (stage === "on") { addEventListener("pointerdown", skip); addEventListener("keydown", skip); }
    return () => { clearTimeout(timer); removeEventListener("pointerdown", skip); removeEventListener("keydown", skip); };
  }, [stage]);
  if (stage === "off") return null;
  return (
    <div className={`fp-intro${stage === "out" ? " fp-out" : ""}`} aria-hidden>
      <div className="fp-em">
        <Image className="fp-gl" src="/img/guilloche-round.webp" alt="" width={600} height={600} unoptimized />
        <svg viewBox="0 0 240 240">{Array.from({ length: 62 }, (_, i) => <line key={i} x1="120" x2="120" y1="4" y2="18" transform={`rotate(${((i * 360) / 62).toFixed(2)} 120 120)`} style={vars({ "--n": i })} />)}</svg>
        <Image className="fp-se" src="/img/seal.webp" alt="" width={172} height={172} unoptimized />
      </div>
      <b>{t("title")}</b><span>{t("sub")}</span>
    </div>
  );
}

type Hit = { title: string; note: string; section: PortalSection; href: string };

// Ctrl+K: the portal's pages, and what the person may see of its findings and trainees.
function Finder({ portal, close }: { portal: Portal; close: () => void }) {
  const t = useTranslations("portal");
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [at, setAt] = useState(0);
  const [records, setRecords] = useState<Hit[]>([]);
  const box = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (!box.current!.open) box.current!.showModal();
    let live = true;
    const add = (hits: Hit[]) => { if (live) setRecords((old) => [...old, ...hits]); };
    if (canOpen(portal, "findings")) void api.get<PortalFinding[]>("portal/findings").then((r) => add((r.data ?? []).map((f) => ({ title: f.evidence, note: f.number, section: "findings", href: `/portal/findings?open=${f.id}` }))));
    if (manages(portal.role) && canOpen(portal, "training")) void api.get<PortalTraining>("portal/training").then((r) => add([...new Set(r.data?.trainees.map((x) => x.name))].map((name) => ({ title: name, note: t("trainee"), section: "training", href: `/portal/training?q=${encodeURIComponent(name)}` }))));
    return () => { live = false; };
  }, [portal, t]);

  const pages: Hit[] = portalSections.filter((s) => canOpen(portal, s)).map((s) => ({ title: t(`nav.${s}`), note: t("section"), section: s, href: portalHref(s) }));
  const hits = [...pages, ...records].filter((x) => plain(`${x.title} ${x.note}`).includes(plain(query.trim()))).slice(0, 8);
  const pick = (hit?: Hit) => { if (hit) { close(); router.push(hit.href); } };
  function key(e: ReactKeyboardEvent) {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); setAt((at + (e.key === "ArrowDown" ? 1 : -1) + hits.length) % (hits.length || 1)); }
    if (e.key === "Enter") { e.preventDefault(); pick(hits[at]); }
  }
  return (
    <dialog ref={box} className="fp-dlg fp-finder" aria-label={t("search")} onClose={close} onKeyDown={key} onClick={(e) => { if (e.target === e.currentTarget) close(); }}>
      <div className="fp-box"><Search className="fp-i" />
        <input autoFocus role="combobox" aria-expanded aria-controls="fp-hits" aria-activedescendant={hits[at] ? `fp-hit-${at}` : undefined} autoComplete="off" value={query} aria-label={t("search")} placeholder={t("searchHint")} onChange={(e) => { setQuery(e.target.value); setAt(0); }} />
      </div>
      <div id="fp-hits" role="listbox" aria-label={t("search")}>
        {hits.map((x, i) => {
          const Icon = sectionIcon[x.section];
          return (
            <div key={x.href + x.title} id={`fp-hit-${i}`} role="option" aria-selected={i === at} className="fp-o" onPointerMove={() => setAt(i)} onClick={() => pick(x)}>
              <span className="fp-sq"><Icon className="fp-i" /></span><span className="fp-grow"><b>{x.title}</b><small><bdi>{x.note}</bdi></small></span>
            </div>
          );
        })}
        {hits.length ? null : <p className="fp-empty">{t("noHits")}</p>}
      </div>
    </dialog>
  );
}
