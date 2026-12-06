"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import QRCode from "qrcode";
import { useEffect, useState, useSyncExternalStore } from "react";

import { useForm, type Values } from "@/components/form";
import { Alert, Button, buttonClass, Field } from "@/components/ui";
import { useToast } from "@/components/ui/toast";
import { api } from "@/lib/api";
import { firstError } from "@/lib/form-errors";
import * as rules from "@/lib/rules";

type Setup = { sharedKey: string; authenticatorUri: string };

// A page cannot tell whether an authenticator app is installed, so there is no automatic redirect to fake: the store
// listing for the platform is offered next to the handoff, and the key stays readable for anyone who won't install one.
const PLAY_STORE = "https://play.google.com/store/apps/details?id=com.google.android.apps.authenticator2";
const APP_STORE = "https://apps.apple.com/app/google-authenticator/id388497605";

export function TwoFactorSetup() {
  const t = useTranslations("twoFactor");
  const auth = useTranslations("auth");
  const common = useTranslations("common");
  const toast = useToast();
  const router = useRouter();
  const [setup, setSetup] = useState<Setup | null>(null);
  const [qr, setQr] = useState<string | null>(null);
  const [codes, setCodes] = useState<string[] | null>(null);
  // The key itself could not be loaded: there is nothing to type a code against, so this is the page's own alert.
  const [loadError, setLoadError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  // Read through the store, not during render: the server has no user agent to branch on, and setting it in an
  // effect would render twice for a link that never changes once the page is open.
  const storeUrl = useSyncExternalStore(
    () => () => {},
    () => (/iPad|iPhone|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1) ? APP_STORE : PLAY_STORE),
    () => null,
  );

  useEffect(() => {
    api.get<Setup>("auth/2fa/setup").then(async (result) => {
      if (!result.data) {
        setLoadError(firstError(result, common("error")));
        toast(firstError(result, common("error")), "error");
        return;
      }
      setSetup(result.data);
      setQr(await QRCode.toDataURL(result.data.authenticatorUri, { margin: 1, width: 200, color: { dark: "#0c2c59" } }));
    });
  }, [common, toast]);

  // The API's rule for this call (TwoFactorCodeDtoValidator): six digits, spaces and dashes allowed.
  const form = useForm<{ recoveryCodes: string[] }>({
    fields: ["code"],
    check: (values: Values) => ({ code: rules.twoFactorCode(values.code) }),
    success: t("enabled"),
  });

  async function copyKey() {
    if (!setup) return;
    try {
      await navigator.clipboard.writeText(setup.sharedKey);
      setCopied(true);
      toast(t("copied"));
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard access can be refused; the key stays selectable on screen, so there is nothing to report.
    }
  }

  if (codes)
    return (
      <div className="flex flex-col gap-4">
        <h2 className="font-semibold text-heading">{t("recoveryTitle")}</h2>
        <p className="text-sm text-ink-muted">{t("recoveryHint")}</p>
        <ul className="grid grid-cols-2 gap-2 rounded-md bg-surface-sunken p-4 font-mono text-sm" dir="ltr">
          {codes.map((c) => <li key={c}>{c}</li>)}
        </ul>
        <Button onClick={() => { router.replace("/"); router.refresh(); }}>{t("done")}</Button>
      </div>
    );

  return (
    <form
      onSubmit={form.handle(async (values) => {
        // The BFF keeps the new multi-factor session's tokens; only the recovery codes come back here.
        return api.session<{ recoveryCodes: string[] }>("2fa/enable", { code: values.code });
      }, (data) => { if (data) setCodes(data.recoveryCodes); })}
      className="flex flex-col gap-4"
      noValidate
    >
      {loadError ? <Alert>{loadError}</Alert> : null}
      {setup ? (
        <>
          <p className="text-sm text-ink-muted">{t("scan")}</p>
          {/* One device only: hand the account straight to the authenticator app instead of asking for a scan. */}
          <a href={setup.authenticatorUri} className={`${buttonClass("outline")} self-center`}>{t("addToApp")}</a>
          <p className="text-center text-xs text-ink-muted">{t("handoffCaveat")}</p>
          {storeUrl ? (
            <a href={storeUrl} target="_blank" rel="noopener noreferrer" className="self-center text-sm text-navy underline">
              {t("getApp")} <bdi className="whitespace-nowrap">Google Authenticator</bdi>
            </a>
          ) : null}
          {/* A data URI made in the browser: next/image has nothing to optimise here. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {qr ? <img src={qr} alt="" width={200} height={200} className="self-center rounded-md" /> : null}
          <code className="self-center rounded-sm bg-surface-sunken px-3 py-2 font-mono text-sm" dir="ltr">{setup.sharedKey}</code>
          {/* One phone, no second screen: the key above is the only way in, so say so and make it copyable. */}
          <p className="text-center text-xs text-ink-muted">{t("samePhone")}</p>
          <Button type="button" variant="outline" onClick={copyKey} className="self-center">
            {copied ? t("copied") : t("copy")}
          </Button>
          <Field label={auth("code")} required inputMode="numeric" autoComplete="one-time-code" dir="ltr"
            hint={t("codeHint")} {...form.field("code")} />
          {form.failure ? <Alert>{form.failure}</Alert> : null}
          <Button type="submit" disabled={form.busy}>{t("enable")}</Button>
        </>
      ) : (
        <p className="text-sm text-ink-muted">{common("loading")}</p>
      )}
    </form>
  );
}
