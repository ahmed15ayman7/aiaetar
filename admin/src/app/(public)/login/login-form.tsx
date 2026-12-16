"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { Alert, Button, Field } from "@/components/ui";
import { setLocale } from "@/i18n/actions";
import { api } from "@/lib/api";

type LoginResult = { status: "Succeeded" | "TwoFactorRequired"; challengeToken?: string };

export function LoginForm({ next }: { next: string }) {
  const t = useTranslations("auth");
  const common = useTranslations("common");
  const router = useRouter();
  const [challenge, setChallenge] = useState<string | null>(null);
  const [recovery, setRecovery] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function finish() {
    // The account's own language becomes the interface language.
    const me = await api.get<{ preferredLanguage: string }>("auth/me");
    if (me.data) await setLocale(me.data.preferredLanguage);
    router.replace(next);
    router.refresh();
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError(null);
    const result = challenge
      ? await api.session<LoginResult>("login/2fa", recovery
        ? { challengeToken: challenge, recoveryCode: form.get("code") }
        : { challengeToken: challenge, code: form.get("code") })
      : await api.session<LoginResult>("login", { email: form.get("email"), password: form.get("password"), rememberMe: form.get("rememberMe") === "on" });
    setBusy(false);

    if (!result.success || !result.data) return setError(result.message ?? common("error"));
    if (result.data.status === "TwoFactorRequired") return setChallenge(result.data.challengeToken ?? null);
    await finish();
  }

  return (
    <form onSubmit={submit} className="stack" style={{ gap: 18 }}>
      {error ? <Alert>{error}</Alert> : null}
      {challenge ? (
        <>
          <p className="notice" style={{ margin: 0 }}>{t("twoFactorHint")}</p>
          <Field key={recovery ? "recovery" : "code"} name="code" label={recovery ? t("recoveryCode") : t("code")} required autoFocus
            autoComplete="one-time-code" inputMode={recovery ? "text" : "numeric"} dir="ltr" />
          <Button type="submit" disabled={busy}>{busy ? <span className="spinner" aria-hidden /> : null}{t("verify")}</Button>
          <button type="button" onClick={() => setRecovery(!recovery)} className="ai-btn ai-btn-ghost">
            {recovery ? t("useCode") : t("useRecovery")}
          </button>
        </>
      ) : (
        <>
          <Field name="email" type="email" label={t("email")} required autoFocus autoComplete="username" dir="ltr" />
          <Field name="password" type="password" label={t("password")} required autoComplete="current-password" dir="ltr" />
          <label className="ack">
            <input type="checkbox" name="rememberMe" /> <span>{t("rememberMe")}</span>
          </label>
          <Button type="submit" disabled={busy}>{busy ? <span className="spinner" aria-hidden /> : null}{t("signIn")}</Button>
          <Link href="/forgot-password" className="sample" style={{ color: "var(--accent-ink)", textDecoration: "underline" }}>{t("forgot")}</Link>
        </>
      )}
    </form>
  );
}
