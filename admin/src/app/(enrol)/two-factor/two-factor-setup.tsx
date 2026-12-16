"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import QRCode from "qrcode";
import { useEffect, useState, type FormEvent } from "react";

import { Alert, Button, Field } from "@/components/ui";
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

  useEffect(() => {
    api.get<Setup>("auth/2fa/setup").then(async (result) => {
      if (!result.data) return setError(result.message ?? common("error"));
      setSetup(result.data);
      setQr(await QRCode.toDataURL(result.data.authenticatorUri, { margin: 1, width: 200, color: { dark: "#0c2c59" } }));
    });
  }, [common]);

  async function enable(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // The BFF keeps the new multi-factor session's tokens; only the recovery codes come back here.
    const result = await api.session<{ recoveryCodes: string[] }>("2fa/enable", { code: new FormData(event.currentTarget).get("code") });
    if (result.success && result.data) setCodes(result.data.recoveryCodes);
    else setError(result.message ?? common("error"));
  }

  if (codes)
    return (
      <div className="stack">
        <h2 className="card-h" style={{ margin: 0 }}>{t("recoveryTitle")}</h2>
        <p className="muted small" style={{ margin: 0 }}>{t("recoveryHint")}</p>
        <ul className="copy-row grid grid-cols-2 gap-2 ai-mono" dir="ltr">
          {codes.map((c) => <li key={c}>{c}</li>)}
        </ul>
        <Button onClick={() => { router.replace("/"); router.refresh(); }}>{t("done")}</Button>
      </div>
    );

  return (
    <form onSubmit={enable} className="stack">
      {error ? <Alert>{error}</Alert> : null}
      {setup ? (
        <>
          <p className="muted small" style={{ margin: 0 }}>{t("scan")}</p>
          {/* A data URI made in the browser: next/image has nothing to optimise here. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {qr ? <img src={qr} alt="" width={200} height={200} className="self-center rounded-md bg-white p-2" /> : null}
          <code className="copy-row ai-mono self-center" dir="ltr">{setup.sharedKey}</code>
          <Field name="code" label={auth("code")} required inputMode="numeric" autoComplete="one-time-code" pattern="[0-9 ]{6,7}" dir="ltr" />
          <Button type="submit">{t("enable")}</Button>
        </>
      ) : (
        <p className="muted small" style={{ margin: 0 }}>{common("loading")}</p>
      )}
    </form>
  );
}
