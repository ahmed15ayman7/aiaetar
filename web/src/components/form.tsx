"use client";

import { useTranslations } from "next-intl";
import { useState, type FocusEvent, type FormEvent, type ReactNode } from "react";

import { useToast } from "@/components/ui/toast";
import type { RuleError } from "@/lib/rules";

// The public site's own copy of the dashboard's form foundation: one submit hook that owns the busy state, one place
// that puts a refusal under the field it belongs to, one footer, and one toast. It is deliberately small, because the
// site has three forms and the dashboard has thirty.
export type Values = Record<string, string>;

export type Checks = (values: Values) => Record<string, RuleError>;

// What a form's call answers. The site's own routes answer { error } and the system's API answers the envelope; both
// are adapted to this shape by the form that calls them.
export type Result<T> = {
  ok: boolean;
  data?: T | null;
  message?: string | null;
  errors?: Record<string, string[]> | null;
};

export type FormOptions<T> = {
  fields: string[];
  check?: Checks;
  success: string | ((data: T | null | undefined) => string) | null;
};

export type Form<T> = ReturnType<typeof useForm<T>>;

export function useForm<T>({ fields, check, success }: FormOptions<T>) {
  const t = useTranslations("form");
  const { show: toast } = useToast();
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [failure, setFailure] = useState<string | null>(null);

  function messages(found: Record<string, RuleError>): Record<string, string> {
    const placed: Record<string, string> = {};
    for (const [field, error] of Object.entries(found)) {
      if (error) placed[field] = t(error.key, error.values);
    }
    return placed;
  }

  function values(data: FormData): Values {
    const out: Values = {};
    for (const [key, value] of data.entries()) out[key] = typeof value === "string" ? value : "";
    return out;
  }

  // On blur, one field at a time: a visitor hears about a value they have finished typing.
  function onBlur(event: FocusEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) {
    if (!check) return;
    const { name, value } = event.target;
    const found = check({ [name]: value });
    setErrors((current) => {
      const next = { ...current };
      if (found[name]) next[name] = t(found[name]!.key, found[name]!.values);
      else delete next[name];
      return next;
    });
  }

  const field = (name: string) => ({ name, error: errors[name], onBlur });

  function handle(submit: (values: Values, data: FormData) => Promise<Result<T> | null>, onSuccess?: (data: T | null | undefined) => void) {
    return async (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      const data = new FormData(event.currentTarget);
      const entered = values(data);
      if (check) {
        const found = messages(check(entered));
        if (Object.keys(found).length) {
          setErrors(found);
          setFailure(null);
          toast(t("checkFields"), "error");
          return;
        }
      }
      setErrors({});
      setFailure(null);
      setBusy(true);
      const result = await submit(entered, data);
      setBusy(false);
      if (result === null) return;
      if (!result.ok) {
        // The site's routes name no field, so the message is shown where the button is and in the toast: never a
        // silent no-op, never a raw exception.
        const message = Object.values(result.errors ?? {}).flat()[0] ?? result.message ?? t("failed");
        setFailure(message);
        toast(message, "error");
        return;
      }
      if (success !== null) toast(typeof success === "function" ? success(result.data) : success);
      onSuccess?.(result.data);
    };
  }

  const reset = () => {
    setErrors({});
    setFailure(null);
  };

  return { busy, errors, failure, field, handle, reset, setErrors, setFailure, fields };
}

// The end of every form: what the route refused, the "check the highlighted fields" line when a field carries the
// message, and the button. Rendered once so no form forgets either.
export function FormFooter({
  form,
  submit,
  className = "flex justify-end",
  children,
}: {
  form: Pick<Form<unknown>, "busy" | "failure" | "errors">;
  submit: ReactNode;
  className?: string;
  children?: ReactNode;
}) {
  const t = useTranslations("form");
  const hasFieldErrors = Object.keys(form.errors).length > 0;
  return (
    <div className="space-y-3">
      {form.failure ? (
        <p role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
          {form.failure}
        </p>
      ) : null}
      {hasFieldErrors ? (
        <p role="status" className="text-xs font-semibold text-red-300">
          {t("checkFields")}
        </p>
      ) : null}
      <div className={className}>
        {children}
        <button
          type="submit"
          disabled={form.busy}
          className="gold-shimmer w-full bg-gold-gradient px-6 py-3 text-sm font-semibold text-[#0c1a33] disabled:opacity-60 sm:w-auto rounded-lg"
        >
          {form.busy ? "…" : submit}
        </button>
      </div>
    </div>
  );
}
