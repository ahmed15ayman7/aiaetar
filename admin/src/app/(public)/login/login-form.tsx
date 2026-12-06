"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { useForm, type Values } from "@/components/form";
import { Alert, Button, Field } from "@/components/ui";
import { setLocale } from "@/i18n/actions";
import { api } from "@/lib/api";
import * as rules from "@/lib/rules";

type LoginResult = { status: "Succeeded" | "TwoFactorRequired"; challengeToken?: string };

export function LoginForm({ next }: { next: string }) {
  const t = useTranslations("auth");
  const router = useRouter();
  const [challenge, setChallenge] = useState<string | null>(null);
  const [recovery, setRecovery] = useState(false);

  // The API's own rules for these two calls (LoginDtoValidator, TwoFactorLoginDtoValidator), so a typo is answered on
  // the field it belongs to instead of coming back as a 422 the person has to hunt for.
  function check(values: Values): Record<string, rules.RuleError> {
    if (challenge) return { code: recovery ? rules.maxLength(values.code, 32) : rules.twoFactorCode(values.code) };
    return {
      email: rules.first(rules.required(values.email), rules.email(values.email)),
      password: rules.first(rules.required(values.password), rules.maxLength(values.password, 256)),
    };
  }

  const form = useForm<LoginResult>({
    fields: ["email", "password", "code"],
    check,
    // Signing in is not a save the person needs telling about: the page changes, and that is the confirmation.
    success: null,
  });

  async function finish() {
    // The account's own language becomes the interface language.
    const me = await api.get<{ preferredLanguage: string }>("auth/me");
    if (me.data) await setLocale(me.data.preferredLanguage);
    router.replace(next);
    router.refresh();
  }

  return (
    <form
      onSubmit={form.handle(async (values) => {
        if (challenge) {
          return api.session<LoginResult>("login/2fa", recovery
            ? { challengeToken: challenge, recoveryCode: values.code }
            : { challengeToken: challenge, code: values.code });
        }
        return api.session<LoginResult>("login", { email: values.email, password: values.password, rememberMe: values.rememberMe === "on" });
      }, async (data) => {
        // The password was right and the account wants its second step: the form turns into the code field.
        if (data?.status === "TwoFactorRequired") return setChallenge(data.challengeToken ?? null);
        await finish();
      })}
      className="flex flex-col gap-4"
      noValidate
    >
      {form.failure ? <Alert>{form.failure}</Alert> : null}
      {challenge ? (
        <>
          <p className="text-sm text-ink-muted">{t("twoFactorHint")}</p>
          <Field
            key={recovery ? "recovery" : "code"}
            label={recovery ? t("recoveryCode") : t("code")}
            required
            autoFocus
            hint={recovery ? t("recoveryHint") : t("codeHint")}
            autoComplete="one-time-code"
            inputMode={recovery ? "text" : "numeric"}
            dir="ltr"
            {...form.field("code")}
          />
          <Button type="submit" disabled={form.busy}>{t("verify")}</Button>
          <button type="button" onClick={() => { setRecovery(!recovery); form.reset(); }} className="text-sm text-accent-ink underline">
            {recovery ? t("useCode") : t("useRecovery")}
          </button>
        </>
      ) : (
        <>
          <Field type="email" label={t("email")} required autoFocus autoComplete="username" dir="ltr"
            hint={t("emailHint")} {...form.field("email")} />
          <Field type="password" label={t("password")} required autoComplete="current-password" dir="ltr"
            hint={t("passwordHint")} {...form.field("password")} />
          <label className="flex items-center gap-2 text-sm text-ink">
            <input type="checkbox" name="rememberMe" className="size-4 accent-navy" /> {t("rememberMe")}
          </label>
          <Button type="submit" disabled={form.busy}>{t("signIn")}</Button>
          <Link href="/forgot-password" className="text-sm text-accent-ink underline">{t("forgot")}</Link>
        </>
      )}
    </form>
  );
}
