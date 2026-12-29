"use client";

import { ChevronDown, Eye, FileText, Minus, Plus, Search, Table2, Trash2, UploadCloud, X } from "lucide-react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState, ViewTransition, type ComponentProps, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";

import { DateInput } from "@/components/ui";
import type { ApiResult } from "@/lib/api";
import { daysUntil, portalHref, type PortalSection } from "@/lib/portal";

export const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
// A CSS variable or two on an element: --n is its place in a staggered entrance.
export const vars = (values: Record<`--${string}`, string | number>) => values as CSSProperties;

// Charts and numbers play once per visit: true only the first time this id is shown. Reduced motion is CSS's job.
const seen = new Set<string>();
export function useFirst(id: string) {
  const [first] = useState(() => !seen.has(id));
  useEffect(() => { seen.add(id); }, [id]);
  return first;
}

export function useDates() {
  const t = useTranslations("portal.due");
  const tag = useLocale() === "ar" ? "ar-EG-u-nu-latn" : "en-GB";
  const write = (iso: string, options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(tag, { timeZone: "Africa/Cairo", ...options }).format(new Date(iso.length === 7 ? `${iso}-01` : iso));
  return {
    date: (iso?: string | null) => (iso ? write(iso, { day: "numeric", month: "long", year: "numeric" }) : "—"),
    time: (iso: string) => write(iso, { day: "numeric", month: "long", year: "numeric", hour: "numeric", minute: "2-digit" }),
    month: (iso: string) => write(iso, { month: "short" }),
    due: (iso: string) => {
      const days = daysUntil(iso);
      return days < 0 ? t("late", { days: -days }) : days === 0 ? t("today") : t("left", { days });
    },
  };
}

export function useMoney() {
  const t = useTranslations("portal");
  return (amount: number) => t("money", { amount: amount.toLocaleString("en-US") });
}

export function Num({ v, id, fmt = (n) => n.toLocaleString("en-US") }: { v: number; id: string; fmt?: (n: number) => string }) {
  const first = useFirst(`n-${id}`);
  const [n, set] = useState(first ? 0 : v);
  const now = useRef(n);
  useEffect(() => {
    const from = now.current;
    if (from === v) return;
    const quick = still();
    let start = 0;
    let frame = requestAnimationFrame(function step(at) {
      start ||= at;
      const k = quick ? 1 : Math.min(1, (at - start) / 900);
      now.current = Math.round(from + (v - from) * (1 - (1 - k) ** 4));
      set(now.current);
      if (k < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [v]);
  return <span className="fp-num">{fmt(n)}</span>;
}

export const Code = ({ children }: { children: ReactNode }) => <bdi className="fp-code" dir="ltr">{children}</bdi>;
export const Tag = ({ k = "", children }: { k?: string; children: ReactNode }) => <span className={`fp-tag fp-${k || "plain"}`}>{children}</span>;
export const Avatar = ({ name }: { name: string }) => <span className="fp-av" aria-hidden>{name.trim().replace(/^ال/, "").charAt(0)}</span>;
export const Late = ({ iso }: { iso: string }) => <small className={daysUntil(iso) < 0 ? "fp-late" : ""}>{useDates().due(iso)}</small>;

export const Btn = ({ k = "", icon, busy, children, ...rest }: ComponentProps<"button"> & { k?: string; icon?: ReactNode; busy?: boolean }) => (
  <button type="button" {...rest} aria-busy={busy || undefined} className={`fp-btn ${k}`}>{busy ? <span className="fp-spin" /> : icon}{children}</button>
);

// The sections open to the signed-in account, given once by the shell.
export const OpenSections = createContext<PortalSection[]>([]);
export function useOpen() {
  const sections = useContext(OpenSections);
  return (section: PortalSection) => sections.includes(section);
}
// A link to a page of the portal, left out when that page is not open to this account.
export function LinkBtn({ k = "", icon, children, href, ...rest }: Omit<ComponentProps<typeof Link>, "href"> & { href: string; k?: string; icon?: ReactNode }) {
  const sections = useContext(OpenSections);
  return sections.some((s) => portalHref(s) === href.split("?")[0]) ? <Link {...rest} href={href} className={`fp-btn ${k}`}>{icon}{children}</Link> : null;
}
// A file goes through the BFF; the server names it and decides how it opens.
export function FileLink({ path, children }: { path: string; children: ReactNode }) {
  return <a className="fp-btn fp-s" href={`/api/backend/portal/${path}`} target="_blank" rel="noreferrer"><Eye className="fp-i" />{children}</a>;
}

// A page and its heading. The heading is the other half of the card on the home page that opens this section.
export function Page({ section, title, sub, act, children }: { section?: PortalSection; title: string; sub?: ReactNode; act?: ReactNode; children: ReactNode }) {
  const heading = <div className="fp-ph"><div><h1>{title}</h1>{sub ? <p>{sub}</p> : null}</div>{act}</div>;
  return (
    <ViewTransition exit="fp-page" default="none">
      <main>{section ? <ViewTransition name={`fp-${section}`} share="fp-morph" default="none">{heading}</ViewTransition> : heading}{children}</main>
    </ViewTransition>
  );
}

type TableData = { h: string[]; r: ReactNode[][] };
export function Card({ title, sub, act, children, table, className = "" }: { title: string; sub?: ReactNode; act?: ReactNode; children: ReactNode; table?: TableData; className?: string }) {
  const t = useTranslations("portal");
  const [asTable, set] = useState(false);
  return (
    <section className={`fp-card ${className}`}>
      <header>
        <div><h2>{title}</h2>{sub ? <p>{sub}</p> : null}</div>
        <div className="fp-row">
          {act}
          {table ? <button type="button" className="fp-ib fp-sm" aria-pressed={asTable} aria-label={t("asTable", { title })} title={t("asTableShort")} onClick={() => set(!asTable)}><Table2 className="fp-i" /></button> : null}
        </div>
      </header>
      {asTable && table ? <Table {...table} /> : children}
    </section>
  );
}

// On a phone each row becomes a small card, its cells labelled from data-l.
export function Table({ h, r, empty, onRow }: TableData & { empty?: string; onRow?: (index: number) => void }) {
  const t = useTranslations("portal");
  if (!r.length) return <p className="fp-empty">{empty ?? t("empty")}</p>;
  return (
    <table>
      <thead><tr>{h.map((x, i) => <th key={i} scope="col">{x}</th>)}</tr></thead>
      <tbody>
        {r.map((row, i) => (
          <tr key={i} className={onRow ? "fp-go" : ""} onClick={onRow ? (e) => { if (!(e.target as Element).closest("button,a,select")) onRow(i); } : undefined}>
            {row.map((c, j) => <td key={j} data-l={h[j]}>{c}</td>)}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export const Details = ({ rows }: { rows: [string, ReactNode][] }) => (
  <dl className="fp-kv">{rows.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value || "—"}</dd></div>)}</dl>
);

/* ---- fields: each takes the wiring useForm's field(name) gives ---- */
type Wiring = { label: string; name: string; error?: string; hint?: string };

function Field({ label, name, error, hint, children }: Wiring & { children: ReactNode }) {
  return (
    <div className={`fp-f${error ? " fp-bad" : ""}`}>
      <label htmlFor={`f-${name}`}>{label}</label>
      {children}
      {error ? <p className="fp-err" id={`f-${name}-error`} role="alert">{error}</p> : hint ? <p className="fp-hint" id={`f-${name}-hint`}>{hint}</p> : null}
    </div>
  );
}
const aria = ({ name, error, hint }: Wiring) => ({ "aria-invalid": error ? true : undefined, "aria-describedby": error ? `f-${name}-error` : hint ? `f-${name}-hint` : undefined });

export function TextField({ label, error, hint, icon, ...rest }: Omit<ComponentProps<"input">, "name"> & Wiring & { icon?: ReactNode }) {
  const wiring = { label, error, hint, name: rest.name };
  return <Field {...wiring}><div className="fp-box">{icon}<input {...rest} {...aria(wiring)} id={`f-${rest.name}`} /></div></Field>;
}

export function AreaField({ label, error, hint, maxLength = 2000, defaultValue = "", onInput, ...rest }: Omit<ComponentProps<"textarea">, "name" | "defaultValue"> & Wiring & { defaultValue?: string }) {
  const [length, setLength] = useState(defaultValue.length);
  const wiring = { label, error, hint, name: rest.name };
  return (
    <Field {...wiring}>
      <div className="fp-box fp-area">
        <textarea rows={4} {...rest} {...aria(wiring)} id={`f-${rest.name}`} defaultValue={defaultValue} maxLength={maxLength} onInput={(e) => { setLength(e.currentTarget.value.length); onInput?.(e); }} />
        <span className="fp-count" style={vars({ "--p": length / maxLength })}><i /><bdi>{length}/{maxLength}</bdi></span>
      </div>
    </Field>
  );
}

// A native select the house picker opens in our own look (components/pickers.tsx).
export const Pick = ({ small, ...rest }: ComponentProps<"select"> & { small?: boolean }) => (
  <span className={`fp-pick${small ? " fp-sm" : ""}`}><select {...rest} /><ChevronDown className="fp-i" aria-hidden /></span>
);
export function PickField({ label, error, hint, ...rest }: Omit<ComponentProps<"select">, "name"> & Wiring) {
  const wiring = { label, error, hint, name: rest.name };
  return <Field {...wiring}><Pick {...rest} {...aria(wiring)} id={`f-${rest.name}`} /></Field>;
}
export function DateField({ label, error, hint, ...rest }: Omit<ComponentProps<"input">, "name"> & Wiring) {
  const wiring = { label, error, hint, name: rest.name };
  return <Field {...wiring}><DateInput {...rest} {...aria(wiring)} id={`f-${rest.name}`} /></Field>;
}

export function Stepper({ label, name, value, onChange, min = 1, max = 500 }: { label: string; name: string; value: number; onChange: (n: number) => void; min?: number; max?: number }) {
  const t = useTranslations("portal");
  const to = (n: number) => onChange(Math.max(min, Math.min(max, n)));
  return (
    <Field label={label} name={name}>
      <div className="fp-box fp-step">
        <button type="button" className="fp-in" aria-label={t("less")} disabled={value <= min} onClick={() => to(value - 1)}><Minus className="fp-i" /></button>
        <input id={`f-${name}`} name={name} inputMode="numeric" value={value} dir="ltr" onChange={(e) => to(Number(e.target.value.replace(/\D/g, "")) || min)}
          onKeyDown={(e) => { if (e.key === "ArrowUp" || e.key === "ArrowDown") { e.preventDefault(); to(value + (e.key === "ArrowUp" ? 1 : -1)); } }} />
        <button type="button" className="fp-in" aria-label={t("more")} disabled={value >= max} onClick={() => to(value + 1)}><Plus className="fp-i" /></button>
      </div>
    </Field>
  );
}

export const Switch = ({ on, onChange, label, disabled }: { on: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) => (
  <button type="button" role="switch" aria-checked={on} aria-label={label} disabled={disabled} className="fp-sw" onClick={() => onChange(!on)} />
);

export function SearchBox({ value, onChange, label }: { value: string; onChange: (v: string) => void; label: string }) {
  const t = useTranslations("portal");
  const input = useRef<HTMLInputElement>(null);
  return (
    <div className="fp-box fp-find"><Search className="fp-i" />
      <input ref={input} type="text" role="searchbox" value={value} aria-label={label} placeholder={label} autoComplete="off" onChange={(e) => onChange(e.target.value)} />
      {value ? <button type="button" className="fp-in" aria-label={t("clearSearch")} onClick={() => { onChange(""); input.current?.focus(); }}><X className="fp-i" /></button> : null}
    </div>
  );
}

// One choice of a few, with a thumb that slides between them.
export function Segment({ value, onChange, options, label }: { value: string; onChange: (v: string) => void; options: [string, ReactNode][]; label: string }) {
  const box = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = box.current!;
    const place = () => {
      const on = el.querySelector<HTMLElement>("[aria-checked=true]");
      if (on) for (const [k, v] of [["--x", on.offsetLeft], ["--y", on.offsetTop], ["--w", on.offsetWidth], ["--h", on.offsetHeight]] as const) el.style.setProperty(k, `${v}px`);
    };
    place();
    const observer = new ResizeObserver(place);
    observer.observe(el);
    return () => observer.disconnect();
  });
  function key(e: KeyboardEvent) {
    const rtl = document.documentElement.dir === "rtl" ? -1 : 1;
    const by = ({ ArrowDown: 1, ArrowUp: -1, ArrowLeft: -rtl, ArrowRight: rtl } as Record<string, number>)[e.key];
    if (!by) return;
    e.preventDefault();
    const i = (options.findIndex((o) => o[0] === value) + by + options.length) % options.length;
    onChange(options[i][0]);
    box.current!.querySelectorAll("button")[i].focus();
  }
  return (
    <div className="fp-seg" role="radiogroup" aria-label={label} ref={box} onKeyDown={key}><i aria-hidden />
      {options.map(([v, l]) => <button key={v} type="button" role="radio" aria-checked={v === value} tabIndex={v === value ? 0 : -1} onClick={() => onChange(v)}>{l}</button>)}
    </div>
  );
}

const FILE_LIMIT = 10 * 1024 * 1024;
const fileSize = (bytes: number) => (bytes < 1e5 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1048576).toFixed(1)} MB`);

// The real file input stays in the form the whole time, over the drop area; a dropped file is handed to it.
export function FileField({ label, name, error }: Wiring) {
  const t = useTranslations("portal.file");
  const [file, setFile] = useState<File | null>(null);
  const [over, setOver] = useState(false);
  const [refused, setRefused] = useState("");
  const input = useRef<HTMLInputElement>(null);
  function take(files: FileList | null) {
    const next = files?.[0] ?? null;
    const reason = !next ? "" : !/^(application\/pdf|image\/(png|jpeg))$/.test(next.type) ? t("type") : next.size > FILE_LIMIT ? t("size") : "";
    setRefused(reason);
    setFile(reason ? null : next);
    if (reason && input.current) input.current.value = "";
  }
  return (
    <Field label={label} name={name} error={refused || (file ? undefined : error)}>
      <div className={file ? "fp-file" : `fp-drop${over ? " fp-over" : ""}`} onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); if (input.current && e.dataTransfer.files.length) { input.current.files = e.dataTransfer.files; take(e.dataTransfer.files); } }}>
        {file ? (
          <>
            <span className="fp-sq fp-ok"><FileText className="fp-i" /></span>
            <div className="fp-grow"><b><bdi>{file.name}</bdi></b><small>{fileSize(file.size)}</small><i className="fp-fill" /></div>
            <button type="button" className="fp-ib fp-sm" aria-label={t("remove")} onClick={() => { input.current!.value = ""; setFile(null); }}><Trash2 className="fp-i" /></button>
          </>
        ) : <><UploadCloud className="fp-i fp-up" /><b>{t("drop")}</b><small>{t("rules")}</small></>}
        <input ref={input} id={`f-${name}`} name={name} type="file" accept=".pdf,.png,.jpg,.jpeg" hidden={Boolean(file)} onChange={(e) => take(e.target.files)} />
      </div>
    </Field>
  );
}

// A form whose file is missing says so under the file, before anything is sent.
export function useNeedsFile() {
  const v = useTranslations("validation");
  return (data: FormData): ApiResult<never> | null => ((data.get("file") as File | null)?.size ? null : { success: false, statusCode: 422, errors: { file: [v("required")] } });
}

// Mounted while it is open; the browser's own dialog keeps the focus inside and gives it back.
export function Modal({ onClose, title, sheet, children }: { onClose: () => void; title: string; sheet?: boolean; children: ReactNode }) {
  const t = useTranslations("portal");
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (!ref.current!.open) ref.current!.showModal(); }, []);
  return (
    <dialog ref={ref} className={`fp-dlg${sheet ? " fp-sheet" : ""}`} aria-label={title} onClose={onClose}>
      <header><h2>{title}</h2><button type="button" className="fp-ib fp-sm" aria-label={t("close")} onClick={() => ref.current!.close()}><X className="fp-i" /></button></header>
      {children}
    </dialog>
  );
}

export function FormFoot({ busy, failure, submit, onCancel }: { busy: boolean; failure: string | null; submit: string; onCancel: () => void }) {
  const common = useTranslations("common");
  return (
    <>
      {failure ? <p className="fp-err" role="alert">{failure}</p> : null}
      <div className="fp-row fp-foot" onMouseDown={(e) => e.preventDefault()}>
        <Btn type="submit" k="fp-p" busy={busy} disabled={busy}>{submit}</Btn>
        <Btn onClick={onCancel}>{common("cancel")}</Btn>
      </div>
    </>
  );
}

// A button with a small panel under it; a click elsewhere or Escape closes it.
export function Menu({ button, children, wide }: { button: (props: { onClick: () => void; "aria-expanded": boolean }) => ReactNode; children: (close: () => void) => ReactNode; wide?: boolean }) {
  const [open, set] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: Event) => { if (!box.current?.contains(e.target as Node)) set(false); };
    const esc = (e: globalThis.KeyboardEvent) => { if (e.key === "Escape") { set(false); box.current?.querySelector("button")?.focus(); } };
    addEventListener("pointerdown", away);
    addEventListener("keydown", esc);
    return () => { removeEventListener("pointerdown", away); removeEventListener("keydown", esc); };
  }, [open]);
  return (
    <div className="fp-menu" ref={box}>
      {button({ onClick: () => set(!open), "aria-expanded": open })}
      {open ? <div className={`fp-pop${wide ? " fp-wide" : ""}`}>{children(() => set(false))}</div> : null}
    </div>
  );
}
