"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useState, type FormEvent } from "react";

import { Alert, Button, Field } from "./ui";
import { api } from "@/lib/api";

type Props = {
  path: string;
  hint: string;
  submitLabel: string;
  fields?: { name: string; type: string; label: string }[];
  hidden?: Record<string, string>;
};

// A one-step public request (forgot password, "not me"): post, then show the backend's own message.
export function RequestForm({ path, hint, submitLabel, fields = [], hidden = {} }: Props) {
  const t = useTranslations("auth");
  const common = useTranslations("common");
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    const body = { ...hidden, ...Object.fromEntries(new FormData(event.currentTarget)) };
    const response = await api.post(path, body);
    setBusy(false);
    setResult({ ok: response.success, message: response.message ?? common("error") });
  }

  if (result?.ok)
    return (
      <div className="stack">
        <Alert tone="success">{result.message}</Alert>
        <Link href="/login" className="sample" style={{ color: "var(--accent-ink)", textDecoration: "underline" }}>{t("toSignIn")}</Link>
      </div>
    );

  return (
    <form onSubmit={submit} className="stack">
      <p className="muted small" style={{ margin: 0 }}>{hint}</p>
      {result ? <Alert>{result.message}</Alert> : null}
      {fields.map((f) => <Field key={f.name} name={f.name} type={f.type} label={f.label} required dir="ltr" />)}
      <Button type="submit" disabled={busy}>{submitLabel}</Button>
    </form>
  );
}
