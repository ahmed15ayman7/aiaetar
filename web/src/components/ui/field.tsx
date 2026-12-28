"use client";

import type { ComponentProps } from "react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

// A labelled input that says what it needs before anything is typed, and what was wrong under the field itself.
// aria-invalid and aria-describedby are wired here, so the message is bound to the input for a screen reader too.
const describedBy = (id: string, hasError: boolean, hasHint: boolean) =>
  hasError ? `${id}-error` : hasHint ? `${id}-hint` : undefined;

export function Field({
  label,
  hint,
  error,
  className,
  ...props
}: ComponentProps<"input"> & { label: string; hint?: string; error?: string; "data-date"?: string }) {
  const id = props.id ?? (props.name ? `f-${props.name}` : undefined);
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Input
        {...props}
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={id ? describedBy(id, Boolean(error), Boolean(hint)) : undefined}
        className={className}
      />
      {error ? (
        <p id={`${id}-error`} role="alert" className="text-xs text-red-300">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-xs text-slate-400">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

// A day, typed as YYYY-MM-DD or picked from the calendar in pickers.tsx, which looks for data-date. Not type="date": the
// browser writes that one in the system's own order and look.
export function DateField(props: ComponentProps<typeof Field>) {
  return (
    <Field placeholder="YYYY-MM-DD" {...props} type="text" data-date="" role="combobox" aria-haspopup="dialog" aria-controls="picker-popup" aria-expanded={false}
      dir="ltr" inputMode="numeric" autoComplete="off" maxLength={10} />
  );
}

export function TextareaField({
  label,
  hint,
  error,
  className,
  ...props
}: ComponentProps<"textarea"> & { label: string; hint?: string; error?: string }) {
  const id = props.id ?? (props.name ? `f-${props.name}` : undefined);
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Textarea
        {...props}
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={id ? describedBy(id, Boolean(error), Boolean(hint)) : undefined}
        className={className}
      />
      {error ? (
        <p id={`${id}-error`} role="alert" className="text-xs text-red-300">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-xs text-slate-400">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function SelectField({
  label,
  hint,
  error,
  className,
  ...props
}: ComponentProps<"select"> & { label: string; hint?: string; error?: string }) {
  const id = props.id ?? (props.name ? `f-${props.name}` : undefined);
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <select
        {...props}
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={id ? describedBy(id, Boolean(error), Boolean(hint)) : undefined}
        className={cn("h-11 w-full rounded-lg border px-2.5 text-base outline-none focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm", className)}
      />
      {error ? (
        <p id={`${id}-error`} role="alert" className="text-xs text-red-300">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-xs text-slate-400">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
