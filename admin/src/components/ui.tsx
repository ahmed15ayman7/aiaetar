import type { ButtonHTMLAttributes, CSSProperties, InputHTMLAttributes, ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";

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

// A document's state (design system "StatusBadge"); `status` is the backend's own name.
const statusTone: Record<string, string> = {
  Issued: "valid",
  Approved: "valid",
  PendingApproval: "pending",
  Suspended: "suspended",
  Revoked: "revoked",
  Expired: "expired",
  Draft: "draft",
  Returned: "draft",
  Superseded: "superseded",
};

export function StatusBadge({ status, label }: { status: string; label: string }) {
  return <span className={`ai-badge ai-badge-${statusTone[status] ?? "draft"}`}>{label}</span>;
}

type FieldProps = InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string; error?: boolean };

export function Field({ label, hint, error, className = "", ...props }: FieldProps) {
  return (
    <label className={`ai-field${error ? " ai-field-error" : ""} ${className}`}>
      <span className="ai-field-label">{label}{props.required ? <span className="ai-req" aria-hidden>*</span> : null}</span>
      <input {...props} className={`ai-input${props.dir === "ltr" || props.type === "email" ? " ai-mono" : ""}`} />
      {hint ? <span className="ai-field-hint">{hint}</span> : null}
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
export function PageHead({ title, sub, crumbs, children }: { title: ReactNode; sub?: ReactNode; crumbs?: [string, string?][]; children?: ReactNode }) {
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
