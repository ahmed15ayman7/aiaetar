import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode } from "react";

// The few design-system pieces the shell needs (Button, Field, alert, card). Built on the theme tokens in globals.css.

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "navy" | "outline" };

const variants = {
  // Gold is for the one primary action of a view (design system "Color"); never white text on gold.
  primary: "bg-accent text-on-accent hover:bg-accent-hover",
  navy: "bg-navy text-on-navy hover:bg-navy-light",
  outline: "border border-line-strong bg-surface text-ink hover:bg-surface-sunken",
};

export function Button({ variant = "primary", className = "", ...props }: ButtonProps) {
  return (
    <button
      {...props}
      className={`inline-flex h-11 items-center justify-center gap-2 rounded-lg px-5 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${variants[variant]} ${className}`}
    />
  );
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

export function Alert({ tone = "error", children }: { tone?: "error" | "success"; children: ReactNode }) {
  const styles = tone === "error" ? "bg-revoked-bg text-revoked" : "bg-valid-bg text-valid";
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
