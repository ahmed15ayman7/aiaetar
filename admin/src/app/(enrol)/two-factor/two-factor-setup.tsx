"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import QRCode from "qrcode";
import { useEffect, useState, type FormEvent } from "react";

import { Alert, Button, buttonClass, Field } from "@/components/ui";
import { api } from "@/lib/api";

type Setup = { sharedKey: string; authenticatorUri: string };

export function TwoFactorSetup() {
  const t = useTranslations("twoFactor");
  const auth = useTranslations("auth");
  const common = useTranslations("common");
  const router = useRouter();
  const [setup, setSetup] = useState<Setup | null>(null);
  const [qr, setQr] = useState<string | null>(null);
  const [codes, setCodes] = useState<string[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    api.get<Setup>("auth/2fa/setup").then(async (result) => {
      if (!result.data) return setError(result.message ?? common("error"));
      setSetup(result.data);
      setQr(await QRCode.toDataURL(result.data.authenticatorUri, { margin: 1, width: 200, color: { dark: "#0c2c59" } }));
    });
  }, [common]);

  async function copyKey() {
    if (!setup) return;
    try {
      await navigator.clipboard.writeText(setup.sharedKey);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard access can be refused; the key stays selectable on screen, so there is nothing to report.
    }
  }

  async function enable(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // The BFF keeps the new multi-factor session's tokens; only the recovery codes come back here.
    const result = await api.session<{ recoveryCodes: string[] }>("2fa/enable", { code: new FormData(event.currentTarget).get("code") });
    if (result.success && result.data) setCodes(result.data.recoveryCodes);
    else setError(result.message ?? common("error"));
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
    <form onSubmit={enable} className="flex flex-col gap-4">
      {error ? <Alert>{error}</Alert> : null}
      {setup ? (
        <>
          <p className="text-sm text-ink-muted">{t("scan")}</p>
          {/* One device only: hand the account straight to the authenticator app instead of asking for a scan. */}
          <a href={setup.authenticatorUri} className={`${buttonClass("primary")} self-center`}>{t("addToApp")}</a>
          <p className="text-center text-xs text-ink-muted">{t("handoffCaveat")}</p>
          {/* A data URI made in the browser: next/image has nothing to optimise here. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {qr ? <img src={qr} alt="" width={200} height={200} className="self-center rounded-md" /> : null}
          <code className="self-center rounded-sm bg-surface-sunken px-3 py-2 font-mono text-sm" dir="ltr">{setup.sharedKey}</code>
          {/* One phone, no second screen: the key above is the only way in, so say so and make it copyable. */}
          <p className="text-center text-xs text-ink-muted">{t("samePhone")}</p>
          <Button type="button" variant="outline" onClick={copyKey} className="self-center">
            {copied ? t("copied") : t("copy")}
          </Button>
          <Field name="code" label={auth("code")} required inputMode="numeric" autoComplete="one-time-code" pattern="[0-9 ]{6,7}" dir="ltr" />
          <Button type="submit">{t("enable")}</Button>
        </>
      ) : (
        <p className="text-sm text-ink-muted">{common("loading")}</p>
      )}
    </form>
  );
}
