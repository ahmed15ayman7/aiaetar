"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useState } from "react";

import { FormFooter, useForm, type Values } from "@/components/form";
import { Alert, Field } from "./ui";
import { api } from "@/lib/api";
import * as rules from "@/lib/rules";

type Props = {
  path: string;
  hint: string;
  submitLabel: string;
  fields?: { name: string; type: string; label: string; hint?: string }[];
  hidden?: Record<string, string>;
};

// A one-step public request (forgot password, "not me"): post, then show the backend's own message. The API's rules
// for these two calls are only "required" and a length cap, so that is all the form refuses.
export function RequestForm({ path, hint, submitLabel, fields = [], hidden = {} }: Props) {
  const t = useTranslations("auth");
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);

  const check = (values: Values): Record<string, rules.RuleError> => {
    const found: Record<string, rules.RuleError> = {};
    for (const field of fields) {
      const value = values[field.name] ?? "";
      found[field.name] = rules.first(rules.required(value), field.type === "email" ? rules.maxLength(value, 256) : null);
    }
    return found;
  };

  const form = useForm<unknown>({ fields: fields.map((f) => f.name), check, success: submitLabel });

  if (result?.ok)
    return (
      <div className="flex flex-col gap-4">
        <Alert tone="success">{result.message}</Alert>
        <Link href="/login" className="text-sm text-accent-ink underline">{t("toSignIn")}</Link>
      </div>
    );

  return (
    <form
      className="flex flex-col gap-4"
      noValidate
      onSubmit={form.handle(async (values) => {
        const response = await api.post(path, { ...hidden, ...values });
        setResult({ ok: response.success, message: response.message ?? t("requestFailed") });
        return response;
      })}
    >
      <p className="text-sm text-ink-muted">{hint}</p>
      {fields.map((f) => (
        <Field key={f.name} type={f.type} label={f.label} hint={f.hint} required dir="ltr" {...form.field(f.name)} />
      ))}
      <FormFooter form={form} submit={submitLabel} className="flex justify-end gap-3" />
    </form>
  );
}
