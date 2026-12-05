import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode } from "react";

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

// A document's state (design system "StatusBadge"); `status` is the backend's own name.
const statusTone: Record<string, string> = {
  Issued: "bg-valid-bg text-valid",
  Approved: "bg-valid-bg text-valid",
  PendingApproval: "bg-pending-bg text-pending",
  Suspended: "bg-suspended-bg text-suspended",
  Revoked: "bg-revoked-bg text-revoked",
  Expired: "bg-expired-bg text-expired",
  Draft: "bg-draft-bg text-draft",
  Returned: "bg-draft-bg text-draft",
  Superseded: "bg-superseded-bg text-superseded",
};

export function StatusBadge({ status, label }: { status: string; label: string }) {
  return <span className={`inline-block rounded-full px-2.5 py-0.5 text-[13px] font-semibold ${statusTone[status] ?? "bg-draft-bg text-draft"}`}>{label}</span>;
}

export function Field({ label, hint, ...props }: InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-sm font-semibold text-ink">{label}</span>
      <input
        {...props}
        className="h-11 rounded-md border border-line-strong bg-surface px-3 text-[15px] text-ink placeholder:text-ink-muted"
      />
      {hint ? <span className="text-[13px] text-ink-muted">{hint}</span> : null}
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

export function Card({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <section className="rounded-lg bg-surface p-6 shadow-card">
      {title ? <h2 className="mb-4 text-[22px] font-bold leading-8 text-heading">{title}</h2> : null}
      {children}
    </section>
  );
}
