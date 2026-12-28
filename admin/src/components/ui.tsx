import type { ButtonHTMLAttributes, CSSProperties, InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";

import { FileInput } from "@/components/file-input";

// The design system's pieces as the prototype renders them (classes from prototype.css: ai-btn, ai-badge, ai-field, ai-card, notice, ph).

type Variant = "primary" | "navy" | "outline" | "ghost" | "danger";
type Size = "sm" | "md" | "lg";
type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size };

// Gold is for the one primary action of a view (design system "Color"); danger is for what can't be undone. Also for links.
export const buttonClass = (variant: Variant = "primary", size: Size = "lg") =>
  `ai-btn ai-btn-${variant}${size === "md" ? "" : ` ai-btn-${size}`}`;

export function Button({ variant = "primary", size = "lg", className = "", ...props }: ButtonProps) {
  return <button {...props} className={`${buttonClass(variant, size)} ${className}`} />;
}

// A record's state (design system "StatusBadge"); `status` is the backend's own name.
const statusTone: Record<string, string> = {
  Issued: "valid",
  Approved: "valid",
  Valid: "valid",
  Active: "valid",
  Published: "valid",
  Accepted: "valid",
  Completed: "valid",
  Succeeded: "valid",
  Delivered: "valid",
  Ready: "valid",
  Handled: "valid",
  New: "pending",
  PendingReview: "pending",
  PendingApproval: "pending",
  Pending: "pending",
  Scheduled: "pending",
  Received: "pending",
  ReceiptSubmitted: "pending",
  InReview: "pending",
  Queued: "pending",
  Running: "pending",
  Suspended: "suspended",
  RevisionsRequested: "suspended",
  Warning: "suspended",
  Revoked: "revoked",
  Rejected: "revoked",
  Invalid: "revoked",
  Failed: "revoked",
  Expired: "expired",
  Draft: "draft",
  Returned: "draft",
  Inactive: "draft",
  Unpaid: "draft",
  Closed: "valid",
  Open: "revoked",
  AwaitingVerification: "pending",
  Major: "revoked",
  Critical: "revoked",
  NoGo: "revoked",
  High: "superseded",
  Go: "valid",
  Minor: "superseded",
  Observation: "pending",
  Opportunity: "valid",
  Incomplete: "draft",
  NotReady: "revoked",
  Conditional: "superseded",
  NotStarted: "draft",
  InProgress: "superseded",
  Passed: "valid",
  Blocked: "revoked",
  Validated: "draft",
  Superseded: "superseded",
  Withdrawn: "superseded",
};

export function StatusBadge({ status, label }: { status: string; label: string }) {
  return <span className={`ai-badge ai-badge-${statusTone[status] ?? "draft"}`}>{label}</span>;
}

// What an input points at with aria-describedby: the error when there is one, otherwise the hint. The id comes
// from the field's name, so the message and the input are bound even before anyone touches the form.
export const describedBy = (id: string | undefined, hasError: boolean, hasHint: boolean) =>
  !id ? undefined : hasError ? `${id}-error` : hasHint ? `${id}-hint` : undefined;

// The message for an input that is not one of the three below (a bare checkbox, a file input, a select written by
// hand): same wording, same place under the field, same wiring.
export function FieldError({ name, error }: { name: string; error?: string }) {
  return error ? <span id={`f-${name}-error`} className="ai-field-hint" style={{ color: "var(--status-revoked)" }}>{error}</span> : null;
}

const fieldLabel = (text: string, required?: boolean) => (
  <span className="ai-field-label">{text}{required ? <span className="ai-req" aria-hidden>*</span> : null}</span>
);

// The hint says what a field needs before anyone types; the API's refusal replaces it under the field itself.
function FieldNote({ id, hint, error }: { id?: string; hint?: string; error?: string }) {
  return error ? <span id={`${id}-error`} className="ai-field-hint">{error}</span> : hint ? <span id={`${id}-hint`} className="ai-field-hint">{hint}</span> : null;
}

type Extra = { label: string; hint?: string; error?: string };

// A day, typed as YYYY-MM-DD or picked from the calendar in components/pickers.tsx, which looks for data-date. Not
// type="date": the browser writes that one in the system's own order and look.
export function DateInput({ className = "", ...props }: InputHTMLAttributes<HTMLInputElement>) {
  const t = useTranslations("picker");
  return (
    <span className="ai-date">
      <input {...props} type="text" data-date="" role="combobox" aria-haspopup="dialog" aria-controls="picker-popup" aria-expanded={false} dir="ltr" inputMode="numeric" autoComplete="off" maxLength={10} placeholder={t("dateFormat")} className={`ai-input ai-mono ${className}`} />
      <CalendarDays className="ai-icon" aria-hidden />
    </span>
  );
}

export function Field({ label, hint, error, className = "", id, ...props }: InputHTMLAttributes<HTMLInputElement> & Extra) {
  const fieldId = id ?? (props.name ? `f-${props.name}` : undefined);
  const Input = props.type === "date" ? DateInput : props.type === "file" ? FileInput : "input";
  return (
    <label htmlFor={fieldId} className={`ai-field${error ? " ai-field-error" : ""} ${className}`}>
      {fieldLabel(label, props.required)}
      <Input
        {...props}
        id={fieldId}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(fieldId, Boolean(error), Boolean(hint))}
        className={`ai-input${props.dir === "ltr" || props.type === "email" ? " ai-mono" : ""}`}
      />
      <FieldNote id={fieldId} hint={hint} error={error} />
    </label>
  );
}

export function Select({ label, hint, error, id, children, ...props }: SelectHTMLAttributes<HTMLSelectElement> & Extra) {
  const fieldId = id ?? (props.name ? `f-${props.name}` : undefined);
  return (
    <label htmlFor={fieldId} className={`ai-field${error ? " ai-field-error" : ""}`}>
      {fieldLabel(label, props.required)}
      <select {...props} id={fieldId} aria-invalid={error ? true : undefined} aria-describedby={describedBy(fieldId, Boolean(error), Boolean(hint))} className="ai-select">
        {children}
      </select>
      <FieldNote id={fieldId} hint={hint} error={error} />
    </label>
  );
}

export function Textarea({ label, hint, error, id, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement> & Extra) {
  const fieldId = id ?? (props.name ? `f-${props.name}` : undefined);
  return (
    <label htmlFor={fieldId} className={`ai-field${error ? " ai-field-error" : ""}`}>
      {fieldLabel(label, props.required)}
      <textarea {...props} id={fieldId} aria-invalid={error ? true : undefined} aria-describedby={describedBy(fieldId, Boolean(error), Boolean(hint))} className="ai-textarea" />
      <FieldNote id={fieldId} hint={hint} error={error} />
    </label>
  );
}

// The prototype's "notice" strip.
const noticeTone = { error: "bad", success: "good", warning: "warn", info: "" };

export function Alert({ tone = "error", children }: { tone?: keyof typeof noticeTone; children: ReactNode }) {
  return (
    <p role={tone === "error" ? "alert" : "status"} className={`notice ${noticeTone[tone]}`} style={{ margin: 0 }}>
      {children}
    </p>
  );
}

export function Card({ title, extra, children, className = "", style }: { title?: ReactNode; extra?: ReactNode; children: ReactNode; className?: string; style?: CSSProperties }) {
  return (
    <section className={`ai-card ${className}`} style={style}>
      {title ? <h2 className="card-h">{title}{extra}</h2> : null}
      {children}
    </section>
  );
}

// The prototype's "PageHead": breadcrumbs, the title, a line under it, and the page's actions on the end side.
export function PageHead({ title, sub, subtitle, crumbs, actions, children }: { title: ReactNode; sub?: ReactNode; subtitle?: ReactNode; crumbs?: [string, string?][]; actions?: ReactNode; children?: ReactNode }) {
  sub ??= subtitle;
  children ??= actions;
  const t = useTranslations("common");
  return (
    <div className="ph">
      <div style={{ minWidth: 0 }}>
        {crumbs ? (
          <nav className="crumbs" aria-label={t("breadcrumb")}>
            {crumbs.map(([label, href], i) => (
              <span key={i} style={{ display: "contents" }}>
                {i ? <span aria-hidden className="inline-block rtl:-scale-x-100">›</span> : null}
                {href ? <Link href={href}>{label}</Link> : <span>{label}</span>}
              </span>
            ))}
          </nav>
        ) : null}
        <h1>{title}</h1>
        {sub ? <p className="ph-sub">{sub}</p> : null}
      </div>
      {children ? <div className="ph-actions">{children}</div> : null}
    </div>
  );
}

// The prototype's table footer: "showing 1–20 of N" and the page numbers, as links (`href(n)` builds page n's URL).
export function TableFoot({ page, pages, size, total, href }: { page: number; pages: number; size: number; total: number; href: (page: number) => string }) {
  const t = useTranslations("common");
  const from = total ? (page - 1) * size + 1 : 0;
  const to = Math.min(page * size, total);
  const step = (n: number, label: string, icon: ReactNode) =>
    n < 1 || n > pages ? <span aria-disabled="true" aria-label={label}>{icon}</span> : <Link href={href(n)} aria-label={label}>{icon}</Link>;
  return (
    <div className="ai-table-foot">
      <span>{t.rich("showing", { range: () => <span className="ai-mono">{`${from}–${to}`}</span>, total: () => <span className="ai-mono">{total}</span> })}</span>
      {pages > 1 ? (
        <nav className="ai-pager" aria-label={t("pages")}>
          {step(page - 1, t("prevPage"), <ChevronRight className="ai-icon ltr:-scale-x-100" />)}
          {Array.from({ length: pages }, (_, i) => i + 1)
            .filter((n) => n === 1 || n === pages || Math.abs(n - page) <= 2)
            .map((n, i, all) => (
              <span key={n} style={{ display: "contents" }}>
                {i && n - all[i - 1] > 1 ? <span aria-hidden>…</span> : null}
                <Link href={href(n)} aria-current={n === page ? "page" : undefined}>{n}</Link>
              </span>
            ))}
          {step(page + 1, t("nextPage"), <ChevronLeft className="ai-icon ltr:-scale-x-100" />)}
        </nav>
      ) : null}
    </div>
  );
}

// The status filter above a register: one link per state (the prototype's tabs).
export function FilterChips({ label, options }: { label: string; options: { label: string; href: string; current: boolean }[] }) {
  return (
    <nav aria-label={label} className="tabs">
      {options.map((o) => (
        <Link key={o.href + o.label} href={o.href} aria-current={o.current ? "page" : undefined} className="tab">{o.label}</Link>
      ))}
    </nav>
  );
}

// Previous/next paging under a register, beside the count (the prototype's table footer).
export function Pagination({ pageIndex, totalPages, totalItems, label, prev, next, hrefFor }: {
  pageIndex: number;
  totalPages: number;
  totalItems: number;
  label: string;
  prev: string;
  next: string;
  hrefFor: (page: number) => string;
}) {
  if (totalItems === 0) return null;
  const step = (n: number, text: string, icon: ReactNode) =>
    n < 1 || n > totalPages ? <span aria-disabled="true" aria-label={text}>{icon}</span> : <Link href={hrefFor(n)} aria-label={text}>{icon}</Link>;
  return (
    <div className="ai-table-foot">
      <span>{label}</span>
      {totalPages > 1 ? (
        <nav className="ai-pager" aria-label={label}>
          {step(pageIndex - 1, prev, <ChevronRight className="ai-icon ltr:-scale-x-100" />)}
          <Link href={hrefFor(pageIndex)} aria-current="page">{pageIndex}</Link>
          {step(pageIndex + 1, next, <ChevronLeft className="ai-icon ltr:-scale-x-100" />)}
        </nav>
      ) : null}
    </div>
  );
}

// Labelled values in a details card (the prototype's "kv" list).
export function Detail({ items }: { items: [string, ReactNode][] }) {
  return (
    <dl className="kv">
      {items.filter(([, value]) => value !== null && value !== undefined && value !== "").map(([label, value], i) => (
        <div key={i} style={{ display: "contents" }}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
