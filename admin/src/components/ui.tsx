import Link from "next/link";
import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";

// The few design-system pieces the shell needs (Button, Field, alert, card). Built on the theme tokens in globals.css.

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof variants };

const variants = {
  // Gold is for the one primary action of a view (design system "Color"); never white text on gold.
  primary: "bg-accent text-on-accent hover:bg-accent-hover",
  navy: "bg-navy text-on-navy hover:bg-navy-light",
  outline: "border border-line-strong bg-surface text-ink hover:bg-surface-sunken",
  // For the one action that can't be undone (revoking).
  danger: "border border-revoked bg-surface text-revoked hover:bg-revoked-bg",
};

// Also for links that look like buttons.
export const buttonClass = (variant: keyof typeof variants = "primary") =>
  `inline-flex h-11 items-center justify-center gap-2 rounded-lg px-5 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${variants[variant]}`;

export function Button({ variant = "primary", className = "", ...props }: ButtonProps) {
  return <button {...props} className={`${buttonClass(variant)} ${className}`} />;
}

// A record's state (design system "StatusBadge"); `status` is the backend's own name.
const statusTone: Record<string, string> = {
  Issued: "bg-valid-bg text-valid",
  Approved: "bg-valid-bg text-valid",
  Valid: "bg-valid-bg text-valid",
  Active: "bg-valid-bg text-valid",
  Published: "bg-valid-bg text-valid",
  Accepted: "bg-valid-bg text-valid",
  Completed: "bg-valid-bg text-valid",
  Succeeded: "bg-valid-bg text-valid",
  Ready: "bg-valid-bg text-valid",
  New: "bg-pending-bg text-pending",
  Handled: "bg-valid-bg text-valid",
  PendingApproval: "bg-pending-bg text-pending",
  Pending: "bg-pending-bg text-pending",
  Scheduled: "bg-pending-bg text-pending",
  Received: "bg-pending-bg text-pending",
  ReceiptSubmitted: "bg-pending-bg text-pending",
  Unpaid: "bg-draft-bg text-draft",
  InReview: "bg-pending-bg text-pending",
  Queued: "bg-pending-bg text-pending",
  Running: "bg-pending-bg text-pending",
  Validated: "bg-draft-bg text-draft",
  Suspended: "bg-suspended-bg text-suspended",
  RevisionsRequested: "bg-suspended-bg text-suspended",
  Warning: "bg-suspended-bg text-suspended",
  Revoked: "bg-revoked-bg text-revoked",
  Rejected: "bg-revoked-bg text-revoked",
  Invalid: "bg-revoked-bg text-revoked",
  Failed: "bg-revoked-bg text-revoked",
  Expired: "bg-expired-bg text-expired",
  Draft: "bg-draft-bg text-draft",
  Returned: "bg-draft-bg text-draft",
  Inactive: "bg-draft-bg text-draft",
  Superseded: "bg-superseded-bg text-superseded",
  Withdrawn: "bg-superseded-bg text-superseded",
};

export function StatusBadge({ status, label }: { status: string; label: string }) {
  return <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-[13px] font-semibold ${statusTone[status] ?? "bg-draft-bg text-draft"}`}>{label}</span>;
}

// What an input points at with aria-describedby: the error when there is one, otherwise the hint. The id comes
// from the field's name, so the message and the input are bound even before anyone touches the form.
export const describedBy = (id: string | undefined, hasError: boolean, hasHint: boolean) =>
  !id ? undefined : hasError ? `${id}-error` : hasHint ? `${id}-hint` : undefined;

// The message for an input that is not one of the three below (a bare checkbox, a file input, a select written by
// hand): same wording, same place under the field, same wiring.
export function FieldError({ name, error }: { name: string; error?: string }) {
  return error ? (
    <span id={`f-${name}-error`} className="text-[13px] text-revoked">
      {error}
    </span>
  ) : null;
}

// Every input says what it needs before anyone types (hint) and shows what the API refused (error) under the field
// itself, so the two never appear at once and nothing is left to a single message at the bottom of the form.
export function Field({ label, hint, error, className = "", id, ...props }: InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string; error?: string }) {
  const fieldId = id ?? (props.name ? `f-${props.name}` : undefined);
  return (
    <label htmlFor={fieldId} className="flex flex-col gap-1.5">
      <span className="text-sm font-semibold text-ink">{label}</span>
      <input
        {...props}
        id={fieldId}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(fieldId, Boolean(error), Boolean(hint))}
        className={`h-11 rounded-md border bg-field px-3 text-[15px] text-ink placeholder:text-ink-muted ${error ? "border-revoked" : "border-line-strong"} ${className}`}
      />
      {error ? (
        <span id={`${fieldId}-error`} className="text-[13px] text-revoked">
          {error}
        </span>
      ) : hint ? (
        <span id={`${fieldId}-hint`} className="text-[13px] text-ink-muted">
          {hint}
        </span>
      ) : null}
    </label>
  );
}

export function Select({ label, hint, error, id, children, ...props }: SelectHTMLAttributes<HTMLSelectElement> & { label: string; hint?: string; error?: string }) {
  const fieldId = id ?? (props.name ? `f-${props.name}` : undefined);
  return (
    <label htmlFor={fieldId} className="flex flex-col gap-1.5">
      <span className="text-sm font-semibold text-ink">{label}</span>
      <select
        {...props}
        id={fieldId}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(fieldId, Boolean(error), Boolean(hint))}
        className={`h-11 rounded-md border bg-field px-3 text-[15px] text-ink ${error ? "border-revoked" : "border-line-strong"}`}
      >
        {children}
      </select>
      {error ? (
        <span id={`${fieldId}-error`} className="text-[13px] text-revoked">
          {error}
        </span>
      ) : hint ? (
        <span id={`${fieldId}-hint`} className="text-[13px] text-ink-muted">
          {hint}
        </span>
      ) : null}
    </label>
  );
}

export function Textarea({ label, hint, error, id, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement> & { label: string; hint?: string; error?: string }) {
  const fieldId = id ?? (props.name ? `f-${props.name}` : undefined);
  return (
    <label htmlFor={fieldId} className="flex flex-col gap-1.5">
      <span className="text-sm font-semibold text-ink">{label}</span>
      <textarea
        {...props}
        id={fieldId}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(fieldId, Boolean(error), Boolean(hint))}
        className={`min-h-24 rounded-md border bg-field px-3 py-2 text-[15px] leading-6 text-ink placeholder:text-ink-muted ${error ? "border-revoked" : "border-line-strong"}`}
      />
      {error ? (
        <span id={`${fieldId}-error`} className="text-[13px] text-revoked">
          {error}
        </span>
      ) : hint ? (
        <span id={`${fieldId}-hint`} className="text-[13px] text-ink-muted">
          {hint}
        </span>
      ) : null}
    </label>
  );
}

const alertTone = { error: "bg-revoked-bg text-revoked", success: "bg-valid-bg text-valid", warning: "bg-suspended-bg text-suspended", info: "bg-pending-bg text-pending" };

export function Alert({ tone = "error", children }: { tone?: keyof typeof alertTone; children: ReactNode }) {
  const styles = alertTone[tone];
  return (
    <p role={tone === "error" ? "alert" : "status"} className={`rounded-md px-3 py-2 text-sm ${styles}`}>
      {children}
    </p>
  );
}

export function Card({ title, extra, children }: { title?: string; extra?: ReactNode; children: ReactNode }) {
  return (
    <section className="rounded-lg bg-surface p-6 shadow-card">
      {title ? (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-[22px] font-bold leading-8 text-heading">{title}</h2>
          {extra}
        </div>
      ) : null}
      {children}
    </section>
  );
}

// The page's one heading, its subtitle and the actions that belong to it (prototype PageHead).
export function PageHead({ title, subtitle, actions, children }: { title: string; subtitle?: ReactNode; actions?: ReactNode; children?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-[30px] font-bold leading-[42px] text-heading">{title}</h1>
        {subtitle ? <p className="mt-1 max-w-[70ch] text-sm text-ink-muted">{subtitle}</p> : null}
        {children}
      </div>
      {actions ? <div className="flex flex-wrap items-start gap-3">{actions}</div> : null}
    </div>
  );
}

// The status filter above a register: one link per state, the current one filled (prototype tabs).
export function FilterChips({ label, options }: { label: string; options: { label: string; href: string; current: boolean }[] }) {
  return (
    <nav aria-label={label} className="flex flex-wrap gap-2 text-sm">
      {options.map((o) => (
        <Link
          key={o.href + o.label}
          href={o.href}
          aria-current={o.current ? "page" : undefined}
          className={`rounded-full px-3 py-1 ${o.current ? "bg-navy text-on-navy" : "bg-surface-sunken text-ink hover:bg-line"}`}
        >
          {o.label}
        </Link>
      ))}
    </nav>
  );
}

// A register's paging, beside the count (prototype DataTable footer).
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
  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm text-ink-muted">
      <span>{label}</span>
      <div className="flex gap-2">
        {pageIndex > 1 ? <Link href={hrefFor(pageIndex - 1)} className={buttonClass("outline")}>{prev}</Link> : null}
        {pageIndex < totalPages ? <Link href={hrefFor(pageIndex + 1)} className={buttonClass("outline")}>{next}</Link> : null}
      </div>
    </div>
  );
}

// One labelled value in a details card (prototype "Detail"/"KV").
export function Detail({ items }: { items: [string, ReactNode][] }) {
  return (
    <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-[minmax(9rem,auto)_minmax(0,1fr)]">
      {items.filter(([, value]) => value !== null && value !== undefined && value !== "").map(([label, value], i) => (
        <div key={i} className="contents">
          <dt className="text-ink-muted">{label}</dt>
          <dd className="min-w-0 break-words text-ink">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
