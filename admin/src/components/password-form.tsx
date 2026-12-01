"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useState, type FormEvent } from "react";

import { Alert, Button, Field } from "./ui";
import { api } from "@/lib/api";

// Choosing a password from an emailed link (invitation or reset). The backend checks the token and the rules.
export function PasswordForm({ userId, token }: { userId?: string; token?: string }) {
  const t = useTranslations("auth");
  const common = useTranslations("common");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!userId || !token) return <Alert>{t("invalidLink")}</Alert>;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    if (form.get("newPassword") !== form.get("confirm")) return setError(t("passwordsDiffer"));
    setBusy(true);
    const result = await api.post("auth/reset-password", { userId, token, newPassword: form.get("newPassword") });
    setBusy(false);
    if (result.success) setDone(result.message ?? "");
    else setError(Object.values(result.errors ?? {}).flat().join(" ") || result.message || common("error"));
  }

  if (done !== null)
    return (
      <div className="flex flex-col gap-4">
        <Alert tone="success">{done}</Alert>
        <Link href="/login" className="text-sm text-accent-ink underline">{t("toSignIn")}</Link>
      </div>
    );

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      {error ? <Alert>{error}</Alert> : null}
      <Field name="newPassword" type="password" label={t("newPassword")} hint={t("passwordRule")} required minLength={12} autoComplete="new-password" dir="ltr" />
      <Field name="confirm" type="password" label={t("confirmPassword")} required minLength={12} autoComplete="new-password" dir="ltr" />
      <Button type="submit" disabled={busy}>{t("savePassword")}</Button>
    </form>
  );
}
