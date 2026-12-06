"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState, type FocusEvent, type FormEvent } from "react";

import { useToast } from "@/components/ui/toast";
import { Button, Field } from "@/components/ui";
import { setLocale } from "@/i18n/actions";
import { api } from "@/lib/api";
import { errorsFor, firstError, focusFirst } from "@/lib/form-errors";
import * as rules from "@/lib/rules";

type LoginResult = { status: "Succeeded" | "TwoFactorRequired"; challengeToken?: string };

// The fields this form can show a message on: the API keys its errors by these names.
const fields = ["email", "password", "code"];

export function LoginForm({ next }: { next: string }) {
  const t = useTranslations("auth");
  const common = useTranslations("common");
  const v = useTranslations("validation");
  const toast = useToast();
  const router = useRouter();
  const [challenge, setChallenge] = useState<string | null>(null);
  const [recovery, setRecovery] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  // The API's own rules for these two calls (LoginDtoValidator, TwoFactorLoginDtoValidator), so a typo is answered on
  // the field it belongs to instead of coming back as a 422 the person has to hunt for.
  function fieldError(name: string, value: string): rules.RuleError {
    if (challenge) return recovery ? rules.maxLength(value, 32) : rules.twoFactorCode(value);
    if (name === "email") return rules.first(rules.required(value), rules.email(value));
    if (name === "password") return rules.first(rules.required(value), rules.maxLength(value, 256));
    return null;
  }

  function check(data: FormData): Record<string, string> {
    const found: Record<string, string> = {};
    for (const name of fields) {
      if (!data.has(name)) continue;
      const error = fieldError(name, String(data.get(name) ?? ""));
      if (error) found[name] = v(error.key, error.values);
    }
    return found;
  }

  // On blur, one field at a time: the person learns about a value they have finished typing, not one they are still
  // in the middle of.
  function blur(event: FocusEvent<HTMLInputElement>) {
    const { name, value } = event.target;
    const error = fieldError(name, value);
    setErrors((current) => {
      const next = { ...current };
      if (error) next[name] = v(error.key, error.values);
      else delete next[name];
      return next;
    });
  }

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
    const found = check(form);
    setErrors(found);
    if (Object.keys(found).length) {
      focusFirst(found);
      toast(v("checkFields"), "error");
      return;
    }

    setBusy(true);
    const result = challenge
      ? await api.session<LoginResult>("login/2fa", recovery
        ? { challengeToken: challenge, recoveryCode: form.get("code") }
        : { challengeToken: challenge, code: form.get("code") })
      : await api.session<LoginResult>("login", { email: form.get("email"), password: form.get("password"), rememberMe: form.get("rememberMe") === "on" });
    setBusy(false);

    if (!result.success || !result.data) {
      const mapped = errorsFor(result, fields);
      if (Object.keys(mapped).length) {
        setErrors(mapped);
        focusFirst(mapped);
        toast(v("checkFields"), "error");
      } else {
        toast(firstError(result, common("error")), "error");
      }
      return;
    }
    if (result.data.status === "TwoFactorRequired") return setChallenge(result.data.challengeToken ?? null);
    await finish();
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
      {challenge ? (
        <>
          <p className="text-sm text-ink-muted">{t("twoFactorHint")}</p>
          <Field key={recovery ? "recovery" : "code"} name="code" label={recovery ? t("recoveryCode") : t("code")} required autoFocus
            hint={recovery ? t("recoveryHint") : t("codeHint")} error={errors.code} onBlur={blur}
            autoComplete="one-time-code" inputMode={recovery ? "text" : "numeric"} dir="ltr" />
          <Button type="submit" disabled={busy}>{t("verify")}</Button>
          <button type="button" onClick={() => { setRecovery(!recovery); setErrors({}); }} className="text-sm text-accent-ink underline">
            {recovery ? t("useCode") : t("useRecovery")}
          </button>
        </>
      ) : (
        <>
          <Field name="email" type="email" label={t("email")} required autoFocus autoComplete="username" dir="ltr"
            hint={t("emailHint")} error={errors.email} onBlur={blur} />
          <Field name="password" type="password" label={t("password")} required autoComplete="current-password" dir="ltr"
            hint={t("passwordHint")} error={errors.password} onBlur={blur} />
          <label className="flex items-center gap-2 text-sm text-ink">
            <input type="checkbox" name="rememberMe" className="size-4 accent-navy" /> {t("rememberMe")}
          </label>
          <Button type="submit" disabled={busy}>{t("signIn")}</Button>
          <Link href="/forgot-password" className="text-sm text-accent-ink underline">{t("forgot")}</Link>
        </>
      )}
    </form>
  );
}
