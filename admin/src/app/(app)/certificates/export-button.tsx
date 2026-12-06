"use client";

import { Download } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState, type FormEvent } from "react";

import { useToast } from "@/components/toast";
import { Alert, Button, Field } from "@/components/ui";
import { firstError, focusFirst } from "@/lib/form-errors";
import * as rules from "@/lib/rules";

// The register as Excel with the filters on screen. Exporting asks for a fresh 2FA code and lands in the audit log.
export function ExportButton({ filters }: { filters: { status?: string; templateCode?: string; search?: string } }) {
  const t = useTranslations("certificates.export");
  const code = useTranslations("certificate.action");
  const common = useTranslations("common");
  const v = useTranslations("validation");
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [codeError, setCodeError] = useState<string | undefined>(undefined);

  async function run(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const typed = String(new FormData(event.currentTarget).get("code") ?? "");
    // ExportCertificatesDtoValidator wants the six-digit code; the form says so before the file is asked for.
    const refused = rules.twoFactorCode(typed);
    if (refused) {
      const message = v(refused.key, refused.values);
      setCodeError(message);
      focusFirst({ code: message });
      toast(v("checkFields"), "error");
      return;
    }
    setCodeError(undefined);
    setBusy(true);
    setError(null);
    const response = await fetch("/api/backend/certificates/export", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...filters, twoFactorCode: typed }),
    }).catch(() => null);
    setBusy(false);
    if (!response?.ok || !response.headers.get("content-type")?.includes("spreadsheet")) {
      const body = await response?.json().catch(() => null);
      const refusedField = body?.errors?.twoFactorCode?.[0] as string | undefined;
      const message = firstError({ success: false, statusCode: 0, ...body }, common("error"));
      if (refusedField) setCodeError(refusedField);
      else setError(message);
      toast(message, "error");
      return;
    }
    const link = document.createElement("a");
    link.href = URL.createObjectURL(await response.blob());
    link.download = /filename="?([^";]+)/.exec(response.headers.get("content-disposition") ?? "")?.[1] ?? "certificates.xlsx";
    link.click();
    URL.revokeObjectURL(link.href);
    setOpen(false);
    toast(t("done"));
  }

  return (
    <div className="flex flex-col items-end gap-3">
      <Button variant="outline" aria-expanded={open} onClick={() => { setOpen(!open); setError(null); setCodeError(undefined); }}>
        <Download size={16} aria-hidden />
        {t("open")}
      </Button>
      {open ? (
        <form onSubmit={run} className="flex w-full max-w-sm flex-col gap-3 rounded-lg border border-line bg-surface p-4 shadow-card" noValidate>
          <p className="text-sm text-ink-muted">{t("note")}</p>
          <Field name="code" label={code("code")} required inputMode="numeric" autoComplete="one-time-code" autoFocus
            hint={t("codeHint")} error={codeError} />
          {error ? <Alert>{error}</Alert> : null}
          <Button type="submit" disabled={busy}>{busy ? common("loading") : t("run")}</Button>
        </form>
      ) : null}
    </div>
  );
}
