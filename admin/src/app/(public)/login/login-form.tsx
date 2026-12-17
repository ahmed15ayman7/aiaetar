"use client";

import { Eye, EyeOff, KeyRound } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore } from "react";

import { useAction, useForm, type Values } from "@/components/form";
import { Alert, Button, Field } from "@/components/ui";
import { setLocale } from "@/i18n/actions";
import { api, type ApiResult } from "@/lib/api";
import { cancelled, getPasskey, noSubscription, passkeyPlacement } from "@/lib/passkey";
import * as rules from "@/lib/rules";

type LoginResult = { status: "Succeeded" | "TwoFactorRequired"; challengeToken?: string };

export function LoginForm({ next }: { next: string }) {
  const t = useTranslations("auth");
  const router = useRouter();
  const [challenge, setChallenge] = useState<string | null>(null);
  const [recovery, setRecovery] = useState(false);
  const [show, setShow] = useState(false);
  const [remember, setRemember] = useState(false);
  // Known only in the browser: whether it can use a passkey, and whether this is a phone, where it comes first.
  const passkeys = useSyncExternalStore(noSubscription, passkeyPlacement, () => "none" as const);
  const passkeyAction = useAction();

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
    draft: false,
    check,
    // Signing in is not a save the person needs telling about: the page changes, and that is the confirmation.
    success: null,
  });

  async function signInWithPasskey(): Promise<ApiResult<LoginResult>> {
    const options = await api.post<{ requestId: string; options: string }>("auth/login/passkey/options", {});
    if (!options.success || !options.data) return { ...options, data: null };
    let credential: string;
    try {
      credential = await getPasskey(options.data.options);
    } catch (error) {
      return { success: false, statusCode: 0, message: cancelled(error) ? t("passkeyCancelled") : t("passkeyFailed") };
    }
    return api.session<LoginResult>("login/passkey", { requestId: options.data.requestId, credential, rememberMe: remember });
  }

  const passkeyButton = (
    <Button type="button" variant={passkeys === "first" ? "primary" : "outline"} disabled={passkeyAction.busy || form.busy}
      onClick={() => void passkeyAction.run(signInWithPasskey, null, () => void finish())}>
      <KeyRound size={16} aria-hidden />
      {t("passkey")}
    </Button>
  );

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
      className="login"
      noValidate
    >
      {form.failure ? <Alert>{form.failure}</Alert> : null}
      {!challenge && passkeyAction.failure ? <Alert>{passkeyAction.failure}</Alert> : null}
      {!challenge && passkeys === "first" ? (
        <>
          {passkeyButton}
          <p className="sample" style={{ margin: 0, textAlign: "center" }}>{t("orPassword")}</p>
        </>
      ) : null}
      {challenge ? (
        <>
          <Alert tone="info">{t("twoFactorHint")}</Alert>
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
          <button type="button" onClick={() => { setRecovery(!recovery); form.reset(); }} className="ai-btn ai-btn-ghost">
            {recovery ? t("useCode") : t("useRecovery")}
          </button>
        </>
      ) : (
        <>
          <Field type="email" label={t("email")} required autoComplete="username webauthn" dir="ltr" {...form.field("email")} />
          <div className="pw">
            <Field type={show ? "text" : "password"} label={t("password")} required autoComplete="current-password" dir="ltr" {...form.field("password")} />
            <button type="button" className="icon-btn" style={{ bottom: form.errors.password ? 27 : 1 }} aria-pressed={show}
              aria-label={show ? t("hidePassword") : t("showPassword")} onClick={() => setShow(!show)}>
              {show ? <EyeOff className="ai-icon" aria-hidden /> : <Eye className="ai-icon" aria-hidden />}
            </button>
          </div>
          <label className="ack">
            <input type="checkbox" name="rememberMe" checked={remember} onChange={(e) => setRemember(e.target.checked)} /> <span>{t("rememberMe")}</span>
          </label>
          <Button type="submit" variant={passkeys === "first" ? "outline" : "primary"} disabled={form.busy}>{t("signIn")}</Button>
          {passkeys === "also" ? passkeyButton : null}
          <p className="sample" style={{ margin: 0 }}><Link href="/forgot-password" style={{ color: "var(--accent-ink)" }}>{t("forgot")}</Link></p>
        </>
      )}
    </form>
  );
}
